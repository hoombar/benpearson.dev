---
title: "Making My Voice Agent Feel Alive"
slug: making-my-voice-agent-feel-alive
content_type: post
summary: "I put speech-to-text back, taught my voice agent to read PDF attachments and built a playground to fiddle with 144 bouncing dots. You can try it here."
date: 2026-12-26
draft: false
tags:
  - ai
  - voice
  - android
  - mcp
---

We’ve added a set of animations to my voice agent, both on the web and in the Android app. I can now tell at a glance whether it’s listening to me, talking back or off looking something up.

The bit I particularly like is watching the same 144 dots rearrange themselves into a little thinking face when the agent calls a tool, then into musical notes when it puts me on hold.

<video controls muted loop playsinline preload="metadata" style="width:100%;border-radius:16px" aria-label="The orb changes from listening to a thinking face, musical notes, speech and idle">
  <source src="orb.mp4" type="video/mp4">
</video>

_Nine seconds, five states: listening, calling a tool, on hold, speaking and idle. [Have a play with Orb Studio](#orb-studio)._

I got sufficiently carried away with this that there’s now a setting for how much the dots should stretch. Quite a long way down the list of things I thought I’d want from a voice assistant when I started building it.

## I put speech-to-text back

In July I wrote about [giving an ElevenLabs agent access to my notes, calendar and tasks](/writing/voice-agent-mcp-boundaries/). In September I [moved the speech side of it onto a mini PC in my house](/writing/bringing-my-voice-agent-in-house/). I was particularly pleased with myself for managing to remove speech-to-text from the whole process.

One of the first things I did in October was put it back.

The September version sent the recording of my question straight to Gemini. That worked nicely until I wanted to try a model that couldn’t listen to me.

I can now pick a model from [OpenRouter](https://openrouter.ai/) in the app. The bit I care about for this is quite specific. A model might be multimodal because it can look at photos, which is of very little use to me when I’m talking to it.

```mermaid
flowchart TD
  Mic[Android or web microphone] --> End[Detect the end of my turn]
  End --> Audio{Can this model<br/>take audio?}
  Audio -->|Yes| Model[Selected model via OpenRouter]
  Audio -->|No| Local[Transcribe on Minibot<br/>Whisper or Parakeet]
  Local -->|Text| Model
  Model <-->|Tool calls and results| Server[Minibot MCP server]
  Model -->|Reply text| Voice[Pocket TTS on Minibot]
  Voice --> Playback[Play the reply]
```

There’s a slightly odd consequence of this. If I pick a model that can’t handle audio, the recording of my voice stays in my house. If I pick one that can, I send it the recording. Either way the model still gets the contents of my question.

I’ve added pricing to the model picker, estimated costs to conversations and timings at various points in the speech pipeline. If there’s a long pause before I get an answer I’d quite like to know how much of it I spent waiting for the model and how much I spent waiting for my own code.

## It’s in the attachment

Imagine asking when the coach leaves for a school trip. The agent finds the right email, reads the entire thread and comes back with the digital equivalent of:

> Please see the attached letter for details.

At which point I’m getting my phone out, finding the email it’s just found for me and opening the PDF.

I’ve been chipping away at things like this in `minibot-voice-mcp`, the [MCP](https://modelcontextprotocol.io/) server that gives the agent access to my stuff. It can now open an attachment from a Gmail message or read a document it’s found in Google Drive. Both end up going through the same bit of code.

```mermaid
flowchart TD
  Mail[Find the Gmail thread] --> Attachment[Choose the attachment]
  Drive[Search Google Drive] --> File[Choose the file]
  File --> Extract[Extract text on Minibot]
  Attachment --> Extract
  Extract --> Read[Read in order]
  Extract --> Search[Find a phrase]
  Search --> Passage[Nearby text and PDF page number]
```

For a long PDF the agent can ask for the passages containing “coach” rather than put the entire document into the model’s context. It’s a literal search, so if the letter says “We’ll be leaving school at 8.30am” it might be better off just reading the letter. And if somebody’s scanned a piece of paper and emailed it as a PDF, I’m still getting my phone out. I haven’t added OCR.

There are a few less exciting changes in much the same vein. I can ask for a filtered list of Todoist tasks and then get the full details of one of them. I can search Drive with a few words from a filename. The voice server also picks up the list of tools from MCP, which saves me keeping a second list up to date.

## What do you say whilst you’re waiting?

By September I’d already put myself on hold. There’s [a recording of it in the previous post](/writing/bringing-my-voice-agent-in-house/#hold-music-and-tool-calls).

I’ve since experimented with little sequences of taps and recorded a selection of short phrases in each of the eight English [Pocket TTS](https://github.com/kyutai-labs/pocket-tts) voices. If I’ve been waiting a second, the server can play one of these without having to wait for the speech synthesiser as well.

One of the more fiddly changes was deciding when it was OK to say “I’ll check the calendar”.

> “Can you add a task to remind me to check the calendar?”

The word calendar is there. I’d be quite surprised if it went off and read my calendar.

For a few days I had code trying to work this out from the transcript. I’ve since deleted it. If there’s a single calendar lookup actually running, it can say it’s checking the calendar. If the model is still deciding what to do, “One moment” will do. It gets one of these per turn, however many tools it ends up calling.

## Hang on, I didn’t hear that

There’s a similar problem in the other direction. Say the model has given me five things I need to do today and I interrupt it halfway through the second one.

If I then ask “What was the last one again?”, there are two fairly reasonable answers to that question.

On Android I now use the playback position on the phone to trim the assistant’s reply in the conversation history. I keep the chunks of speech that finished playing and drop the one I interrupted. I don’t have timings for individual words, so it’s still an approximation.

I also let a tool call that’s already been sent carry on. Talking over the agent as it reads out a Todoist task is a fairly poor way of telling it I’ve changed my mind about creating it.

## Back to the dots

<div style="display:grid;grid-template-columns:1fr 1fr;background:#0a0b10;border-radius:16px;overflow:hidden">
  <img src="listening.webp" alt="The listening orb with blue dots moving inwards" style="width:100%;margin:0">
  <img src="speaking.webp" alt="The speaking orb with orange dots moving outwards" style="width:100%;margin:0">
</div>

_The blue dots move inwards as I speak. The orange ones move outwards as the agent replies._

The web version has 144 dots, each attached to its destination by a spring. To draw the face I sample points along the lines of an SVG drawing. The nice bit is sorting those points by their angle around the centre before assigning them to the dots. Otherwise a dot on the left of the circle might end up on the right eyebrow and you get a lot of traffic through the middle.

For speech, the renderer splits the audio into 24 frequency bands. Different parts of the circle react to different bits of the sound. The dots also get a little trail depending on how quickly they’re moving towards or away from the centre. As a dot slows down to change direction the trail disappears.

That’s the stretch setting.

## Orb Studio

It’s quite tedious having a conversation with a voice agent when what you’re actually interested in is whether its eyebrows bounce too much. So we built a little playground for the animations.

This is the same JavaScript renderer the web app uses. Try turning **Bounce** right up and switching between **Tool call** and **Hold music**. Then pick **Speaking**, turn the sound on and wind **Stretch** down to zero.

{{< orb-studio >}}

With the sound off it simulates the speech. Turn it on and you’re seeing the browser analyse a couple of samples bundled with this post. The listening button plays a recording too, so you don’t need to give my blog access to your microphone.

I’ve ended up putting the controls in the settings on both the phone and the web app, complete with a live preview. They’re saved on the device, so I can have a different amount of bounce on my phone and my laptop.

I’m still most likely to use the thing whilst walking the dog, with the phone in my pocket, where I can’t see any of this.
