---
title: "Making It Easier to Fix My Home Assistant Automations"
slug: trying-home-assistant-changes-before-merging
content_type: post
summary: "I wanted to describe a broken Home Assistant automation out loud, review the fix on my phone and try it in the house before merging it."
date: 2026-12-12
draft: false
tags:
  - home-assistant
  - smart-home
  - git
  - agents
---

I tend to notice a broken [Home Assistant](https://www.home-assistant.io/) automation when I'm doing something else. By the time I sit down to fix it, I've usually forgotten half the details. What I'd like to do, while I'm still standing in the kitchen, is say something like this:

> When I open the door and the alarm starts counting down, the kitchen strip should turn red. At the moment, as soon as I walk into the kitchen, the motion sensor changes it back to the usual lighting. Can you fix that?

That was the problem with my kitchen [WLED](https://kno.wled.ge/) strip. Before anything changed in the house, I wanted to see what the agent thought I'd asked for. And if the fix made things worse, I wanted a way back.

I borrowed the idea from [Yuval's Home Assistant workflow](https://yuweiss.dev/my-ai-workflow-for-home-assistant-config/). His agent opens a pull request (PR) and he gets a notification on his phone that lets him try the change in the house before merging it.

## The Request Goes In Todoist

[My voice agent](/writing/bringing-my-voice-agent-in-house/) can already add tasks to [Todoist](https://todoist.com/). For the first one I typed “fix kitchen alarm light” and put the details in the description.

I asked the coding agent to pick up the task. It opened a PR and ticked it off in Todoist.

I keep my YAML in a private GitHub repo. The agent edits `automations.yaml`, the same file Home Assistant's editor writes to. I still need [Home Assistant backups](https://www.home-assistant.io/integrations/backup/) for things like helpers and integration settings in `.storage`.

## Two Buttons On My Phone

**Open PR** takes me to GitHub. I ask the agent to include a Mermaid flowchart in the PR description. If I want to know what happens when the motion timer expires, I can follow an arrow rather than scroll through several levels of nested YAML on my phone.

**Try PR** loads that revision into Home Assistant. Then I can walk into the kitchen and try it.

```mermaid
flowchart TD
  Task["Todoist request"] --> Proposal["Agent opens or updates a PR"]
  Proposal --> Phone["Home Assistant phone notification"]
  Phone -->|"Open PR"| Review["Read the diff and diagram"]
  Review -->|"Back to the notification"| Phone
  Phone -->|"Try PR"| Trial["Load the checked revision<br/>on Home Assistant"]
  Trial --> Test["Test it on the real devices"]
  Test -->|"Works"| Merge["Merge to main"]
  Test -->|"Needs a fix"| Restore["Restore previous config"]
  Restore --> Proposal
```

> By the time a change reaches `main`, I want to have seen it work in the house.

The two buttons come from the [Home Assistant Companion app's actionable notifications](https://companion.home-assistant.io/docs/notifications/actionable-notifications/). On Android, [`sticky: "true"`](https://companion.home-assistant.io/docs/notifications/notifications-basic/#sticky-notification) means I can open GitHub and still find **Try PR** in the notification shade when I come back. Reusing the notification's `tag` lets the script replace it with the trial result.

## What Actually Goes Live

My mini PC, [`minibot`](/writing/stop-carrying-the-agent-around/), already has the Home Assistant config directory mounted. A Python script there listens for `mobile_app_notification_action` over Home Assistant's WebSocket. Each **Try PR** button sends an ID tied to a specific commit.

I merge `main` into the branch before a trial. When I tap **Try PR**, the script takes a lock and checks that there's no other trial running, the PR is still open and neither branch has moved.

It also compares the tracked files on the mount with `main`. If I've tweaked a motion timeout in the Home Assistant UI, Git knows nothing about it. The script spots the difference and stops.

I checked the config offline first. On `minibot`, the script saves a copy of `automations.yaml`, writes the new file and checks it again through the [Home Assistant API](https://developers.home-assistant.io/docs/api/rest/). If the check or `automation.reload` fails, the script tries to put the old file back. If both succeed but the automation does the wrong thing, I can roll back from `minibot`.

My first **Try PR** button expired after two hours because the script held the lock while it waited for me. That was a nuisance. Having a spare minute to read a diff doesn't mean I'm at home to test the alarm. Now the script only takes the lock when I tap.

## The Bit The Config Check Couldn't Tell Me

The first time I tapped **Try PR**, the kitchen strip was off. I opened the door and [Alarmo](https://github.com/nielsfaber/alarmo) went into `pending`, the countdown before the alarm goes off. The strip stayed dark. I hadn't even got as far as testing the motion sensor.

The config had passed its checks. So had the automation actually run?

It had. In the PR diagram, the “No” branch of “Is the WLED already on?” led to “Leave the strip alone”. The [automation trace](https://www.home-assistant.io/docs/automation/testing/#traces) showed it had taken exactly that path.

I rolled back the trial and asked the agent to make the strip turn on red as soon as the alarm enters `pending` or `triggered`. Kitchen motion should leave it red, and the usual no-motion timer should leave the strip on while the warning is active.

Here's the revised PR description, rendered locally. Follow the branch that starts with disarming the alarm. If someone's in the kitchen, the normal lighting comes back. If the kitchen's empty, the strip turns off. I can check both outcomes without opening the YAML.

[![Revised pull request showing how the kitchen strip stays red during an alarm warning, even when motion is detected or the timer expires.](home-assistant-pr-description.webp)](home-assistant-pr-description.webp)

The controller's `Red` preset already turns the strip on. A simulated test confirmed that `pending` now applied `Red` even when the strip started off.

I got another **Try PR** notification and went back to the kitchen. This time the strip turned red and stayed red when I walked in. I merged the PR.

Next time an automation plays up, I can ask for a fix out loud while I'm still standing in the kitchen. I can read the PR when I've got a spare minute and try it when I'm home. And if the strip stays dark again, I can put the old automation back.
