"use strict";

// Keep the cue, the click and the scoring window on the same beat grid.
// Mic attacks carry their onset time even though analysis finishes later.
function runLearnSession({lesson,capo=0,meter,mic,pads=false,vi,onBeat,onFeedback,onFinish,onError}) {
  const {events,bpm} = lesson;
  const usePads = !mic && pads && lesson.test && lesson.mode !== "pulse";
  const mode = mic || usePads ? lesson.mode : "pulse";
  const beatMs = 60000 / bpm;
  const bar = parseInt(meter,10) || 4;
  const windowMs = Math.min(beatMs/2,300);
  const analysisMs = mic ? 300 : 0;
  const controller = new AbortController();
  const {signal} = controller;
  const clicks = [], results = [], attempts = [];
  let audio, releaseMic, timer, firstClick, firstBeat;
  let nextClick = -4, nextCue = -4;

  function stop() {
    if (signal.aborted) return;
    clearTimeout(timer);
    controller.abort();
    releaseMic?.();
    for (const node of clicks) node.stop();
    clicks.length = 0;
  }

  function fail(error) {
    if (signal.aborted) return;
    stop();
    onError(error);
  }

  function register(attack) {
    if (signal.aborted || firstBeat === undefined || !Number.isFinite(attack.time)) return;
    const elapsed = attack.time - firstBeat;
    const i = Math.round(elapsed/beatMs);
    if (i < results.length || i >= events.length) return;
    const delta = elapsed - i*beatMs;
    if (Math.abs(delta) > windowMs) return;
    // A strum or a double tap can produce multiple attacks. Count only the
    // closest one, and never assign an attack to more than one beat.
    if (!attempts[i] || Math.abs(delta) < Math.abs(attempts[i].delta)) {
      attempts[i] = {attack,delta};
    }
  }

  function scoreDueBeats(elapsed) {
    while (!signal.aborted && results.length < nextCue) {
      const i = results.length;
      const {attack,delta=null} = attempts[i] || {};
      // After an early attack, allow a closer one on either side of the beat.
      // A late attack can be scored right away. Wait longer for missing beats.
      const wait = attack ? (delta < 0 ? -delta + analysisMs : 0) : windowMs + analysisMs;
      if (elapsed - i*beatMs < wait) break;
      const name = events[i], prev = events[i-1];
      // Only the listener hears the transposition. The pads use written cues.
      const sounding = mic && capo && mode !== "pulse" ? learnShift(name,capo) : name;
      const pitch = attack && mic && mode !== "pulse"
        ? scoreLearnPitch(attack,sounding,mode)
        : {correct:mode === "pulse",heard:""};
      const result = learnCoachBeat({name,prev,mode,delta,beatMs,sounding,...pitch,
        pads:usePads,selected:attack?.label},vi);
      results.push(result);
      onFeedback(result,i);
    }
  }

  function tick() {
    if (signal.aborted) return;
    try {
      if (audio.state && audio.state !== "running") throw new Error("Audio interrupted");
      const now = audio.currentTime;
      const elapsed = performance.now() - firstBeat;
      // Schedule slightly ahead with Web Audio. Never replay a burst of old
      // clicks if the main thread was busy rendering the page.
      while (nextClick < events.length) {
        const at = firstClick + nextClick*beatMs/1000;
        if (at > now + .1) break;
        const i = nextClick++;
        if (at < now) continue;
        const accent = i < 0 ? i === -4 : i % bar === 0;
        const node = metroTick(true,accent,volumeLevel() * (mic ? .35 : 1),at);
        if (node) clicks.push(node);
      }
      while (!signal.aborted && nextCue < events.length && elapsed >= nextCue*beatMs) {
        onBeat(nextCue++);
      }
      scoreDueBeats(elapsed);
      if (signal.aborted) return;
      if (results.length === events.length && elapsed >= events.length*beatMs) {
        const summary = learnCoachSummary(results,{...lesson,mode,pads:usePads},vi);
        stop();
        onFinish({...summary,results,seconds:Math.round(events.length*beatMs/1000)});
        return;
      }
      timer = setTimeout(tick,15);
    } catch (error) {
      fail(error);
    }
  }

  async function start() {
    if (!events?.length || !Number.isFinite(beatMs) || beatMs <= 0) {
      throw new Error("A lesson needs a tempo and at least one beat");
    }
    audio = soundContext();
    if (audio.state === "suspended") await audio.resume();
    if (signal.aborted) return;
    if (mic) {
      releaseMic = await startLearnListener(register,fail,{signal});
      if (signal.aborted) {
        releaseMic();
        return;
      }
    }
    // Start counting only after permission is granted. Keep the count-in
    // fixed at four clicks even in e.g. 3/4 or 6/8.
    const lead = 80 + 4*beatMs;
    firstClick = audio.currentTime + lead/1000;
    firstBeat = performance.now() + lead + (audio.outputLatency || 0)*1000;
    tick();
  }

  start().catch(fail);
  return {
    stop,
    tap(label) {
      if (mic || (usePads && (typeof label !== "string" || !label.trim()))) return;
      register({time:performance.now(),label});
    }
  };
}
