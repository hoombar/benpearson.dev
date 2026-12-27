---
title: "Building Two Browser Games with GPT-6.3 Astra"
slug: building-two-browser-games-with-astra
content_type: post
summary: "I built two browser games without writing any of the code. Knowing roughly what was going on underneath still made a big difference to how quickly I could fix them."
date: 2026-12-27
draft: false
tags:
  - ai
  - games
  - software-engineering
---

The animals in my game were standing inside the trees. I told the model that the collision detection didn't seem to be working, attached a screenshot, and about seven minutes later they were walking around them.

The game is [Genesis](https://genesis.benpearson.dev), a small island where animals eat, hunt, breed and evolve. I built it alongside [Dream Machine](https://dream-machine.benpearson.dev), where you draw a creature and watch it teach itself to walk. GPT-6.3 Astra, on medium effort, took about 22 minutes to get from an empty directory to a playable Genesis, and about 17 minutes for Dream Machine.

I didn't write any of the code for either of them. As a software engineer, I don't think I need to write code by hand any more. What I still found useful was understanding the level just below what I was asking for: roughly how the thing works, what the parts are called, and which one is probably misbehaving.

## The two games

Dream Machine is an inventor's sketchbook, meant to be fun for a five-year-old. You start with a ready-made creature like Pip, or go to the workshop and draw your own with far too many legs. Then you press **Evolve**. The game tries 36 versions of the creature's movement, keeps the ones that did best, and uses those to make the next generation. Nobody animated the walk. An X-ray view shows the joints and motors doing the work, and once a creature can get about, you can race it against another one.

<div class="img-pair">
<img src="dream-machine-home.webp" alt="Dream Machine's opening screen, with a furry red creature called Pip standing in a painted meadow">
<img src="dream-machine-workshop.webp" alt="The Dream Machine workshop, with drawing tools on the left and creature parts on the right">
<img src="dream-machine-walk.webp" alt="The X-ray view of a long-legged creature after 251 generations of training">
<img src="dream-machine-race.webp" alt="Two trained creatures, Stride and Pip, racing over ten metres">
</div>

Genesis is more of a wildlife documentary. Each animal inherits its traits from its parents with small mutations, and new species can branch off or die out while you watch. You can click on any animal and follow it around, or switch on the director and let the game find something happening. The world carries on without you, through sunset and into the night.

<div class="img-pair">
<img src="genesis-island.webp" alt="The Genesis island in daylight, with forest, mountains and a river">
<img src="genesis-fox.webp" alt="Following a red Emberfox through the trees in Genesis, with its energy, health and genome shown alongside">
<img src="genesis-chase.webp" alt="The Genesis director showing a fox chasing a deer-like Suncrest between the trees">
<img src="genesis-dusk.webp" alt="The Genesis island at dusk, with pink clouds and darker water">
</div>

## One agent wrote the brief, another built it

I didn't sit down and type out a perfect prompt. I started in a separate session by asking what would make an impressive demo within my five-hour usage window, and we talked through the options. Once I'd settled on what I wanted, I asked that agent to write a full brief, and pasted it into a fresh session to do the build.

The briefs were long. They covered how each game should feel, what had to be properly simulated, and that the build agent should test and look at its own work before handing it over. How to implement the physics was left to Astra, and I was impressed by how much of each brief made it into something I could play.

Each build used roughly a fifth of my five-hour allowance on a $20 subscription. Dream Machine also used two image-generation calls for its artwork, which cost $4.34 at the very most. At that price I'd rather build an idea to find out if it's any good than spend an evening deciding whether to start.

## Knowing what to call the problem

Both games mostly worked first time, and the interesting part was fixing what didn't.

With the animals and trees, I could have said “it looks a bit messy” and might have got a tidier-looking island. “Collision detection” is the name for working out whether two objects are touching or overlapping, so using it, and saying which things were overlapping, pointed at a specific kind of fix.

My diagnosis wasn't quite right, though. The collision detection wasn't working badly. It didn't exist. The trees were only scenery, and the simulation deciding where animals went had no idea they were there. Astra worked that out from the code, then gave every animal, tree and rock a circular boundary. The check itself is tiny:

```ts
// Too close if the gap between centres is less than both radii combined
(p.x - x) ** 2 + (p.z - z) ** 2 < (p.radius + radius) ** 2
```

Detecting an overlap doesn't fix it, so animals also needed something to do about it. They now test the step they're about to take, and try other directions if it's blocked. Newborns are placed in the nearest clear space.

I didn't need to write any of that, or even be completely right. Knowing the concept existed was enough to get the conversation to the right place.

> I don't need to write the code, but it helps to know what the code is probably doing.

## When the model does exactly what you asked

Dream Machine's problem was harder to spot. After 700 generations, one of my creatures was still falling over. More training clearly wasn't helping, so I told Astra there was probably something wrong in how it was learning.

There was. The game scores each attempt, and those scores decide which versions survive. The scoring was mistaking some of the creature's feet for fallen body parts, and it was happy as long as the head stayed up, even with the body dragging along the ground. Evolution was getting very good at crawling.

The fix gave me a creature that stayed beautifully upright and barely went anywhere. Standing still had become the safe choice, because trying to walk risked falling over. I said I'd expect the walking goal to reward speed as well, since long limbs that work efficiently should cover ground quickly.

That took under five minutes. Forward speed became the main reward, with staying upright multiplying it. Astra rebuilt a creature like mine to test it, and after 250 generations it covered 9.54 metres in six seconds without falling over.

“It still doesn't walk properly” would have been true at every stage. Knowing that something was being scored, and that the score might be rewarding the wrong thing, gave me a much more direct way to steer it.

## What's left for the engineer

Having the idea matters, and it matters more when building it takes twenty minutes. I just don't think the idea is enough on its own. At some point the thing on the screen isn't what you pictured, and you have to explain the difference well enough for the model to act on it.

That's a lot of what software engineers do anyway. We break a problem into parts, guess which part is responsible, and describe what should happen instead. You don't have to be an engineer to do that, but the more you understand about what's happening under the covers, the easier it is to correct the course. Without it you can still get there, probably with more rounds of “no, still broken”.

I also think this is where a gap is opening up. The models are improving quickly, and I can imagine some engineers and makers getting through 10 times as much as they used to, maybe even 100 times for small experiments like these. That's a guess and I haven't measured it. But somebody who has been building this way for a year has had a lot more practice at writing briefs, spotting what's wrong and explaining it than somebody who hasn't started.

What I don't know is how people will pick up that layer underneath if they never have to write the code. I learned what collision detection was long before I could ask a model to add it.
