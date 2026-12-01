---
title: "A heater remote in three passes"
slug: a-new-remote-for-my-patio-heater
content_type: post
summary: "With a friend’s infrared captures and an AI coding agent, I had a first build in minutes. Then I made it easier to use and gave it a completely unnecessary swoosh."
date: 2026-12-01
draft: false
tags:
  - electronics
  - infrared
  - esp32
  - ai-assisted-development
---

Two minutes and 28 seconds after a friend sent me four infrared codes, I had a compiled build for a replacement patio heater remote. About 20 minutes later, I'd flashed it and confirmed it worked on the heater. By the end of the evening it had a colour screen, a synthesised swoosh and 28 sparks that fly out when I send a command.

My patio heater can only be turned on with its remote, and the original had stopped transmitting. There was visible corrosion around the battery contact. All I needed was a way to send **Power, 850W, 1650W and 2500W** without touching the heater's wiring. The rest came in two more passes, once I had something in my hand I could actually try.

![Circuit board from the original heater remote, with corrosion around the battery contact on the left and the infrared LED at the right edge](original-remote-pcb.webp)

*The original remote's board. The battery contact is on the left; the LED that sent the commands is on the right.*

## Pass one: get the heater to turn on

I couldn't read the commands off the traces on the old board, and the [manual I found](https://www.futuradirect.co.uk/a/productsupport/futura-2000w-electric-patio-heater-troubleshooting/futura-200w-electric-patio-heater-troubleshooting) was for a heater with different wattages. I almost built a scanner to try candidate codes. Then a friend with a nearly identical-looking remote captured each button twice with a Zigbee IR blaster. The two captures agreed, so I had four actual commands to try instead of a pile of guesses.

I gave the captures to GPT-6.1 Sol in [OpenCode](https://opencode.ai/) along with the target board, an [M5Stack StickS3](https://docs.m5stack.com/en/core/StickS3). That was enough for it to write and compile a small Arduino sketch. My friend's example used an AtomS3 Lite: the codes carried over, but the pin configuration didn't. On the StickS3 the onboard IR LED uses GPIO46, and `M5.Power.setExtOutput(true)` supplies its power. You can have a perfectly good-looking screen and still get no infrared if you miss that line.

The first build was ready to flash **4 minutes and 14 seconds after my initial request**. I still had to get it onto the device. I flashed M5Stack's [ScrollGraph example](https://docs.m5stack.com/en/arduino/m5sticks3/program) first to check that I could upload to the board. The Arduino IDE stopped at “Hard resetting via RTS pin…” and I sat there thinking it was still doing something. One press of the power/reset button brought up the graph. Then I uploaded the remote sketch, pointed it at the heater and confirmed it worked, about **24 minutes after the initial request**. I've only verified the codes on my own heater.

The captures use NEC, a protocol that sends four bytes: the address, its bitwise inverse, the command, and its inverse. In the [encoder](https://github.com/hoombar/m5stick-heater-ir/blob/main/HeaterIR/nec.h), those four bytes fit in one word:

```cpp
constexpr uint32_t rawNEC(uint8_t address, uint8_t command) {
    return uint32_t(address) | (uint32_t(uint8_t(~address)) << 8)
        | (uint32_t(command) << 16) | (uint32_t(uint8_t(~command)) << 24);
}
```

For Power, `rawNEC(0x00, 0x45)` gives `0xBA45FF00`. The sketch turns that word into a list of pulse timings and lets the ESP32's [RMT peripheral](https://docs.m5stack.com/en/arduino/m5sticks3/ir_nec) drive the 38 kHz infrared carrier. The code can be checked on a computer; pointing the finished remote at the heater is the bit that tells me whether I can use it again.

## Pass two: make it a remote I can read at a glance

Once the four commands worked, I could leave the IR code alone and concentrate on the tiny screen. The second build gave each mode a colour, made the selected command large enough to read at a glance, and added a battery indicator. The side button rotated the screen, rearranging the four buttons from a grid to a row in landscape. That build was ready about **38 minutes from the original request**, including the time I'd spent uploading and testing the first one.

<div class="clip-gallery">
  <figure>
    <img src="power-portrait.png" width="135" height="240" alt="Power selected in blue on the remote’s portrait display">
    <figcaption>Power</figcaption>
  </figure>
  <figure>
    <img src="850w-portrait.png" width="135" height="240" alt="The 850W low-heat setting selected in green">
    <figcaption>850W</figcaption>
  </figure>
  <figure>
    <img src="1650w-portrait.png" width="135" height="240" alt="The 1650W medium-heat setting selected in amber">
    <figcaption>1650W</figcaption>
  </figure>
  <figure>
    <img src="2500w-portrait.png" width="135" height="240" alt="The 2500W high-heat setting selected in orange">
    <figcaption>2500W</figcaption>
  </figure>
</div>

*The four colour-coded modes, shown here in screenshots from the finished firmware.*

## Pass three: try the little things on the device

The dedicated polish round took about **49 minutes**, including the back-and-forth and hardware checks. This is where the turnaround made the most difference. I could try a change, flash it and decide whether I actually liked it, rather than trying to specify the whole thing up front.

For example, I tried automatically selecting 850W after sending Power. That sounded sensible because I usually choose a heat level next, but on the device it felt like the selection had jumped. Power can turn the heater off as well as on, and the remote doesn't know which happened. We took the shortcut out. The final mapping is tap the front button to choose, hold for 0.8 seconds to send once, and leave the selection where it was. My thumb doesn't have to move between buttons to get from Power to a heat setting.

The [button handler](https://github.com/hoombar/m5stick-heater-ir/blob/main/HeaterIR/HeaterIR.ino) has to deal with the release as well as the hold. Otherwise I could send Power and find 850W selected when I lifted my thumb:

```cpp
if (!suppressClicks) {
    if (M5.BtnA.wasHold()) {
        sendSelected();
        suppressClicks = true;
    } else if (M5.BtnB.wasClicked()) {
        rotateDisplay();
    } else if (M5.BtnA.wasClicked()) {
        selectNext();
    }
} else if (M5.BtnA.isReleased() && M5.BtnB.isReleased()) {
    suppressClicks = false;
}
```

It sends nothing on startup and doesn't repeat the command if I keep holding. After five seconds idle the firmware powers down the StickS3 rather than just blanking its screen. That's the remote going off, not the heater.

### Particle effects for a heater remote

The send effect started as an arrow. When I asked for the bigger particle effect, the next build was ready in under three minutes. A bright dot throws out three rings and 28 sparks in the selected command's colour, then the actual interface slides back in with a small bounce. The swoosh is generated from filtered noise on the StickS3, so there's no sound file to ship with the sketch.

Each mode has its own colour. These looping GIFs and their matching stills came straight from the StickS3's capture firmware over USB. They show the send effect, not the heater responding.

<div class="clip-gallery">
  <figure>
    <figcaption>Power · blue</figcaption>
    <picture>
      <source media="(prefers-reduced-motion: no-preference)" srcset="power-portrait.gif" type="image/gif">
      <img src="power-portrait.png" width="135" height="240" alt="Power selected in blue on the portrait display">
    </picture>
  </figure>
  <figure>
    <figcaption>850W · green</figcaption>
    <picture>
      <source media="(prefers-reduced-motion: no-preference)" srcset="850w-portrait.gif" type="image/gif">
      <img src="850w-portrait.png" width="135" height="240" alt="850W selected in green on the portrait display">
    </picture>
  </figure>
  <figure>
    <figcaption>1650W · amber</figcaption>
    <picture>
      <source media="(prefers-reduced-motion: no-preference)" srcset="1650w-portrait.gif" type="image/gif">
      <img src="1650w-portrait.png" width="135" height="240" alt="1650W selected in amber on the portrait display">
    </picture>
  </figure>
  <figure>
    <figcaption>2500W · orange</figcaption>
    <picture>
      <source media="(prefers-reduced-motion: no-preference)" srcset="2500w-portrait.gif" type="image/gif">
      <img src="2500w-portrait.png" width="135" height="240" alt="2500W selected in orange on the portrait display">
    </picture>
  </figure>
</div>

In landscape the four commands sit in a row rather than a grid. The Power animation brings that layout back in the same way:

<picture class="clip-landscape">
  <source media="(prefers-reduced-motion: no-preference)" srcset="power-landscape.gif" type="image/gif">
  <img src="power-landscape.png" width="240" height="135" alt="Power selected in blue on the landscape display, with all four modes in a row">
</picture>

The bounce comes from [a small easing function](https://github.com/hoombar/m5stick-heater-ir/blob/main/HeaterIR/feedback_visuals.h). The return starts one screen height below the resting position, briefly goes past it, then lands at exactly zero. The firmware moves a snapshot of the actual interface, so the labels and battery indicator come back with it.

```cpp
inline int springReturnOffset(float progress, int height) {
    if (progress <= 0) return height;
    if (progress >= 1) return 0;
    const float t = unit(progress) - 1.0f;
    return int(-(2.70158f * t * t * t + 1.70158f * t * t) * height);
}
```

The speaker was the bit I had to listen to on the actual device. It hummed between sends even when it wasn't playing any samples, so the firmware now uses `M5.Speaker.end()` to turn the amplifier off between uses. The first swoosh after boot also tended to lose its opening. The sketch now queues a short stretch of silence to give the audio hardware time to settle. The IR has already gone out by then, and neither the swoosh nor **Last sent** tells me whether the heater picked it up.

It was about **1 hour 46 minutes from the first request to the final control build**. That's elapsed time for this session, not a claim that the entire repair took two and a half minutes. My friend supplied the codes, the agent could turn a request into a build quickly, and I still had to point the remote at the heater or listen to the speaker to know if we'd made anything better. I could have stopped at the first working version. What I liked was that trying the next idea was quick enough that I didn't have to.

The [source, Arduino upload instructions and full screen gallery are on GitHub](https://github.com/hoombar/m5stick-heater-ir).
