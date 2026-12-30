---
title: "Building Contraption with GPT-6.3 Astra"
slug: building-contraption-with-astra
content_type: post
summary: "I built a game where you can make ridiculously elaborate machines. It took nearly a million generated tokens and I still had to ask what a button was connected to."
date: 2026-12-30
draft: false
tags:
  - ai
  - games
  - software-engineering
---

One of the more difficult things about building [Contraption](https://contraption.benpearson.dev/) was explaining to an AI why a perfectly good machine shouldn't work.

A penny rolls down a ramp and hits a little red button. A shelf tips and another ten pennies roll off. What’s the button connected to?

<div class="img-pair">
<img src="before.webp" alt="A red button at the end of a ramp, with a gap between it and the shelf of pennies below.">
<img src="after.webp" alt="The same button with a brass line running down to a red catch underneath the shelf.">
</div>

In the first picture, absolutely nothing.

## The game

I spent a few days over Christmas building a 3D game for making Rube Goldberg machines. I used GPT-6.3 Astra in [OpenCode](https://opencode.ai/) for most of it, with a stint on GPT-6.2 Sol.

There are five showcases you can sit back and watch. In *The Last Pin* a rolling pin sets off a domino run which eventually leads to a bowling ball knocking over a set of skittles. In *The Photo Finish* two balls race down a pair of spiral tracks.

<div class="img-pair">
<img src="bowling.webp" alt="The bowling ball knocking the skittles towards a brass bell in The Last Pin.">
<img src="race.webp" alt="The red ball just ahead of the green one on the two spiral tracks in The Photo Finish.">
</div>

There’s also a tightrope unicyclist in *The Big Top*, a library full of books which spell out RETURNED in *Overdue* and the penny arcade in *The Penny Falls*.

You can build your own from scratch with **New build**, but I'd start by picking a showcase and clicking **Edit machine**. The showcases are built out of the same parts you get in the editor. You can take one to bits, change the angle of a track and see how much of the rest of the machine you've broken.

## How did the button pass the tests?

The game is written in TypeScript. [Three.js](https://threejs.org/) draws it and [Rapier](https://rapier.rs/) handles the rigid body physics, alongside some custom code for things like mechanisms that move along a guide.

The simulation runs at 180 steps a second and works without a browser. That meant Astra could build a machine, run it all the way through and check what happened without having to draw a single frame. It could even take the first penny out and check that the rest of the machine stopped working.

Which it did.

The problem was that the button knew which shelf it was supposed to release. When the penny hit it, the code changed the shelf from a fixed object to one that was free to move. Gravity did the rest. I could have put the button on the other side of the room and it would have worked just as well.

In the second picture the plunger operates a little hydraulic catch via the brass line. The red bit under the shelf has to move about 17mm to get out of the way. The weight of the pennies then tips the shelf.

That gave us a much better test. Leave the penny in, let it hit the button, but jam the catch. Does the shelf stay up?

## Is gravity wrong?

I ended up playing through the showcases, taking screenshots and sending them back to Astra. Quite a few of the machines felt slow enough that I started to wonder whether we'd got gravity wrong.

Gravity was fine. The pinsetter in *The Last Pin* was a particularly good example. With ten pins in it, it took 8.31 seconds to release them. With the adjustable damping taken out it took 0.94 seconds. We'd effectively fitted it with a very good door closer.

Reducing the damping from 52 to 8 N·s/m got it down to 1.62 seconds.

## How many tokens?

I had a look in OpenCode’s local database. The total for the build session, up to the point where I asked it to write this post, was **273,952,582 tokens**.

That sounds ridiculous until you look at how much of it was reading the same context over and over again.

| What OpenCode recorded | Tokens |
| --- | ---: |
| Cached input | 267,414,436 |
| Uncached input | 5,581,029 |
| Output, including tool calls and conversation summaries | 840,901 |
| Reasoning | 116,216 |

I was more interested in where the **957,117 generated tokens** went. That's the output and reasoning added together. Astra accounted for 839,139 of those and Sol for 117,978.

I grouped the replies by what I'd asked it to do. I asked for three of the showcases together, so I can't reliably split those out. Likewise, there's physics work throughout the build. The audit near the bottom is just the final pass.

| What I asked for | Generated tokens |
| --- | ---: |
| Early prototypes, sandbox, physics and editor | 266,168 |
| Ten classic machines, challenges, workshop improvements and showcase planning | 228,746 |
| The Last Pin, first version | 15,323 |
| The Big Top, first version | 10,038 |
| Planning and building Overdue, The Photo Finish and The Penny Falls | 88,954 |
| Rebuilding those three | 78,891 |
| Extending the five showcases, checking connections, collisions and pacing | 231,901 |
| Final physics audit and fixes | 30,652 |
| Loading screen | 2,969 |
| Publishing the game | 3,475 |
| **Total** | **957,117** |

The final physics audit alone took more tokens than the first versions of *The Last Pin* and *The Big Top* put together.

Those 2,969 tokens for the loading screen were because I thought it would be nice to have a tiny machine to watch while the big ones loaded. It's a Newton's cradle on a three second loop. I then asked for it to do a full run even if the game had already loaded.

So after all that effort speeding things up, I made [the game](https://contraption.benpearson.dev/) take three seconds to start.
