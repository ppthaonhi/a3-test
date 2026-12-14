"use strict";

// The caller owns the video stream. All landmark detection and drawing happen
// here on the device. No video frame is saved, encoded, or sent over the wire.
const handTracking = (() => {
  const t = (en,vi) => language === "vi" ? vi : en;
  const base = new URL("./assets/tracking/",document.baseURI);
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  // The WASM bootstrap uses a global ModuleFactory. Serialize initialization
  // if a camera is closed and immediately reopened in another tool.
  let initialization = Promise.resolve();

  async function asset(name,signal) {
    const response = await fetch(new URL(name,base),{signal});
    if (!response.ok) throw new Error(name);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length) throw new Error(name);
    // Some static hosts already decode .gz responses.
    if (bytes[0]!==31 || bytes[1]!==139) return bytes;
    const data = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Uint8Array(await new Response(data).arrayBuffer());
  }

  async function loadDetector(signal) {
    const [{HandLandmarker},model,wasm] = await Promise.all([
      import("./assets/tracking/vision.js"),asset("hand.task.gz",signal),asset("vision.wasm.gz",signal)
    ]);
    const job = initialization.then(async()=>{
      if (signal.aborted) return;
      const url = URL.createObjectURL(new Blob([wasm],{type:"application/wasm"}));
      try {
        return await HandLandmarker.createFromOptions({
          wasmLoaderPath:new URL("vision-wasm.js",base).href, wasmBinaryPath:url
        },{
          baseOptions:{modelAssetBuffer:model,delegate:"CPU"},
          numHands:2, runningMode:"VIDEO",
          minHandDetectionConfidence:.45, minHandPresenceConfidence:.45, minTrackingConfidence:.45
        });
      } finally {
        URL.revokeObjectURL(url);
      }
    });
    initialization = job.then(()=>{},()=>{});
    return job;
  }

  // Project the detected palms into the mirrored video, with x and y in the
  // same pixel space. Use the thumb/index for the pick and the grip for the neck.
  function project(landmarks,width,height) {
    return landmarks.filter(hand=>hand.length===21)
      .map(hand=>hand.map(({x,y,z})=>({x:(1-x)*width,y:y*height,z:(z||0)*width})))
      .sort((a,b)=>a[9].x-b[9].x);
  }

  function placement(hands,side,width) {
    if (hands.length<2) return null;
    const pick = hands[side===1 ? 0 : 1], fret = hands[side===1 ? 1 : 0];
    const x = (pick[4].x+pick[8].x+pick[5].x)/3;
    const y = (pick[4].y+pick[8].y+pick[5].y)/3;
    const dx = ((fret[6].x+fret[10].x)/2-x)*side;
    const dy = ((fret[6].y+fret[10].y)/2-y)*side;
    if (dx < .1*width) return null;
    const palm = h => Math.hypot(h[9].x-h[0].x,h[9].y-h[0].y,h[9].z-h[0].z);
    const yaw = clamp((1-palm(fret)/Math.max(1,palm(pick)))*.6,-.35,.35);
    const tilt = clamp((fret[9].z-fret[0].z)/Math.max(1,palm(fret))*.5,-.4,.4);
    return {x,y,angle:Math.atan2(-dy,dx),tilt,yaw,
      size:Math.hypot(dx,dy)/(360*Math.cos(yaw))};
  }

  function skeleton(ctx,hands,side) {
    const size = Math.max(2,ctx.canvas.width/250);
    ctx.save();
    ctx.lineJoin = ctx.lineCap = "round";
    hands.forEach((points,i)=>{
      const picking = hands.length===2 ? i===(side===1?0:1) : (points[9].x<ctx.canvas.width/2)===(side===1);
      const color = picking ? "#ffb7d2" : "#8ff4e8";
      ctx.beginPath();
      for (const chain of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]) {
        ctx.moveTo(points[chain[0]].x,points[chain[0]].y);
        chain.slice(1).forEach(k=>ctx.lineTo(points[k].x,points[k].y));
      }
      ctx.lineWidth = size*1.75;
      ctx.strokeStyle = "#172d47c4";
      ctx.stroke();
      ctx.lineWidth = size;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.lineWidth = size*.55;
      ctx.strokeStyle = "#182842";
      points.forEach(({x,y},j)=>{
        ctx.beginPath();
        const tip = j>0 && j%4===0;
        ctx.arc(x,y,size*(tip?2.05:1.28),0,2*Math.PI);
        ctx.fillStyle = tip ? "#fff" : color;
        ctx.fill();
        ctx.stroke();
      });
    });
    ctx.restore();
  }

  // Extrude the actual outlines of the instrument. Place the string and fret
  // artwork on the face and let the palm depth and scale turn the meshes.
  function build3D(THREE,canvas,model) {
    const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
    const scene = new THREE.Scene(), group = new THREE.Group();
    const camera = new THREE.OrthographicCamera(0,1,1,0,.1,3000);
    camera.position.z = 1200;
    const front = new THREE.DirectionalLight(0xfff8f0,2.1);
    front.position.set(-1,2,3);
    scene.add(group,new THREE.AmbientLight(0xffffff,1.5),front);
    function piece(path,depth,color) {
      const outline = document.createElementNS("http://www.w3.org/2000/svg","path");
      outline.setAttribute("d",path);
      const length = outline.getTotalLength();
      const shape = new THREE.Shape();
      for (let i=0;i<192;i++) {
        const p = outline.getPointAtLength(i*length/192);
        if (i) shape.lineTo(p.x,-p.y); else shape.moveTo(p.x,-p.y);
      }
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
      geometry.translate(0,0,-depth);
      group.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color})));
    }
    piece(model.bodyPath,48,0x774c42);
    piece(model.neckPath,17,0x503237);
    piece(model.headPath,13,0x9b6347);
    const texture = new THREE.CanvasTexture(model.surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    const {surface,originX,originY,scale} = model;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(surface.width/scale,surface.height/scale),
      new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
    face.position.set((surface.width/2-originX)/scale,(originY-surface.height/2)/scale,.5);
    group.add(face);
    return {
      draw(p,side,w,h) {
        if (canvas.width!==w || canvas.height!==h) {
          renderer.setSize(w,h,false);
          camera.right=w;
          camera.top=h;
          camera.updateProjectionMatrix();
        }
        group.position.set(p.x,h-p.y,0);
        group.rotation.set(p.tilt,p.yaw,p.angle,"ZYX");
        group.scale.set(side*p.size,p.size,p.size);
        renderer.render(scene,camera);
      },
      stop() {
        for (const mesh of group.children) {
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
        texture.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      }
    };
  }
  // Cache the instrument once. During tracking only the camera transform changes.
  // Local anchors: picking point (0,0), third fret (360,0).
  function guitarModel(instrument,strings) {
    const bass=instrument==="bass", electric=instrument==="electric", acoustic=!bass&&!electric;
    const count=(bass?[4,5,6]:[6,7,12]).includes(+strings)?+strings:bass?4:6;
    const image=document.createElement("canvas");
    image.width=1480;
    image.height=548;
    const c=image.getContext("2d");
    c.setTransform(2,0,0,2,360,274);
    const ink="#33293a", pearl="#fff4df", chrome=["#7d7988","#fffcf8","#bdbbc1","#777885"];
    function shade(top,bottom,colors) {
      const g=c.createLinearGradient(0,top,0,bottom);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function shape(path,fill,edge,width=1) {
      const p=new Path2D(path);
      if (fill) { c.fillStyle=fill; c.fill(p); }
      if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(p); }
    }
    function dot(x,y,r,color) {
      c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fillStyle=color; c.fill();
    }
    function bar(x,y,w,h,color) {
      c.fillStyle=color; c.fillRect(x,y,w,h);
    }
    c.lineJoin="round";
    const body=acoustic?
      "M-173 0 C-173 -101 -115 -134 -41 -94 S35 -89 75 -89 Q146 -89 146 0 Q146 89 75 89 C35 89 33 54 -41 94 S-173 101 -173 0Z":
      bass?
      "M-164 -10 C-164 -103 -98 -112 -45 -92 C22 -66 49 -123 184 -101 C218 -94 207 -75 179 -72 C106 -66 100 -29 130 -20 L130 21 C76 26 57 56 107 73 Q140 92 83 99 C27 101 11 74 -50 91 S-164 88 -164 -10Z":
      "M-171 0 C-171 -84 -127 -115 -64 -101 C17 -80 48 -129 149 -104 Q190 -94 158 -78 C107 -60 84 -36 118 -18 L118 20 C83 33 70 59 118 78 Q147 103 95 100 C43 98 37 66 -49 96 S-171 73 -171 0Z";
    const finish=acoustic?["#98604d","#e9bb90","#cf9572","#b37c61"]:
      bass?["#397778","#a7e3dd","#6ebdc1","#398492"]:["#984965","#f2bccc","#d68eaa","#9d5576"];
    c.shadowColor="#150e2070"; c.shadowBlur=14; c.shadowOffsetY=6;
    shape(body,ink,pearl,6);
    c.shadowBlur=c.shadowOffsetY=0;
    shape(body,shade(-110,110,finish),ink,1.5);
    c.save();
    c.scale(.968,.953);
    shape(body,null,"#fff8e9a8",2);
    c.restore();
    if(acoustic) {
      for(const [r,color] of [[46,ink],[44,pearl],[42,"#733f39"],[39,pearl],[37,"#271f28"]]) dot(0,0,r,color);
      bar(-91,-41,17,82,shade(-41,41,["#4c3031","#704536","#391e20"]));
    } else {
      shape(bass?"M-66 6 Q-62 -52 34 -47 Q80 -46 122 -75 C70 -33 103 -24 91 -17 L83 24 Q44 53 69 71 Q26 39 -27 65 Q-94 88 -66 6Z":"M-68 6 Q-63 -49 24 -53 Q60 -53 102 -75 C71 -31 88 -29 102 -20 L102 22 Q66 41 84 74 Q31 40 -24 68 Q-99 101 -68 6Z",pearl,ink);
      for(const x of bass?[-39,30]:[-45,8,61]) {
        bar(x-8,-26,16,52,ink);
        bar(x-6,-24,12,48,bass?"#504556":"#aa7585");
        for(let i=0;i<count;i++) dot(x,-19+38*i/(count-1),1.9,pearl);
      }
      for(const [x,y] of [[-104,52],[-74,69]]) {
        dot(x,y,11,ink); dot(x,y,9,shade(y-9,y+9,chrome)); dot(x,y,5,pearl);
      }
      bar(-94,-29,23,58,ink);
      bar(-93,-28,21,56,shade(-28,28,chrome));
    }
    bar(-81,-23,5,46,pearl);
    const nut=435, bridge=-79, fret=i=>bridge+(nut-bridge)*2**(-i/12);
    const board=fret(acoustic?19:22);
    const head=acoustic?"M434 -15 L459 -28 L527 -27 Q549 -19 542 0 Q549 19 527 27 L459 28 L434 15Z":
      "M434 -15 L527 -29 Q562 -23 541 3 Q534 11 509 7 C473 0 470 25 435 15Z";
    shape(head,shade(-29,30,acoustic?finish:["#ce9664","#ffdcac","#c68c59"]),ink,2);
    const neck="M"+board+" -22 L435 -16 L435 16 L"+board+" 22Z";
    shape(neck,shade(-22,22,["#54352e","#956754","#644032"]),pearl,3);
    shape(neck,null,ink,1.4);
    for(let i=1;i<=(acoustic?19:22);i++) {
      const x=fret(i),h=16+6*(nut-x)/(nut-board);
      bar(x-2,-h,2,h*2,"#362528"); bar(x,-h,1.7,h*2,"#d9c4a9");
      const mid=(fret(i-1)+x)/2;
      if([3,5,7,9,15,17,19,21].includes(i)) dot(mid,0,3.9,pearl);
      if(i===12) { dot(mid,-8,3.5,pearl); dot(mid,8,3.5,pearl); }
    }
    bar(nut-2,-17,5,34,pearl);
    const paired=count===12, balanced=acoustic||paired, courses=paired?6:count;
    for(let i=0;i<count;i++){
      const t=paired ? Math.floor(i/2)+(i%2 ? .14 : -.14) : i;
      const y=t/(courses-1)-.5;
      const side=balanced&&i>=count/2?1:-1;
      const slot=side<0?i:count-1-i;
      const x=455+72*slot/(balanced ? (side<0?Math.ceil(count/2):Math.floor(count/2))-1 : count-1);
      const peg=acoustic ? side*18 : side<0 ? -13-(x-455)*.1 : 6-(x-455)*.07;
      const key=side*(acoustic?35:side<0?33+(x-455)*.13:28-(x-455)*.13);
      bar(x-2,Math.min(peg,key),4,Math.abs(key-peg),ink);
      dot(x,key,6.6,ink); dot(x,key,5.7,shade(key-6,key+6,chrome));
      dot(x,peg,5,ink); dot(x,peg,3.9,pearl);
      const path="M-85 "+y*38+" L435 "+y*26+" L"+x+" "+peg;
      const width=(bass?2.5:1.45)-.8*y;
      shape(path,null,"#2c1a1888",width+1.3);
      shape(path,null,"#fff7dc",width);
    }
    return {surface:image,originX:360,originY:274,scale:2,bodyPath:body,headPath:head,neckPath:neck};
  }

  function attach({video,host,hand,instrument="classic",strings}) {
    const overlay = el("canvas",{"aria-hidden":"true",class:"ht-overlay"});
    const frame = el("div",{class:"ht-frame"});
    const hint = el("p",{class:"ht-hint",role:"status"});
    const controls = el("div",{class:"ht-controls"});
    const info = el("div",{class:"ht-info"},hint,controls);
    host.append(frame,info);
    if (frame.moveBefore && frame.isConnected && video.isConnected) frame.moveBefore(video,null);
    else frame.append(video);
    frame.append(overlay);
    const ctx = overlay.getContext("2d");
    const make = (text,onclick) => el("button",{type:"button",text,onclick});
    let active = true, side = hand==="left" ? 1 : -1, visible = true;
    let detector,controller,frameId,rendition,model,layer;
    let filtered,seenAt,prevTime,lastFrame=-Infinity;
    const guitar = make(instrument==="bass" ? t("Bass model","Mô hình bass") : t("Guitar model","Mô hình đàn"),()=>{
      visible = !visible;
      guitar.setAttribute("aria-pressed",String(visible));
      reset();
    });
    guitar.setAttribute("aria-pressed","true");
    const flip = make(t("Swap hands","Đổi tay"),()=>{
      side = -side;
      reset();
    });
    const retry = make(t("Retry tracking","Thử lại"),start);
    controls.append(guitar,flip,retry);
    const tell = text => { if (hint.textContent!==text) hint.textContent = text; };
    function reset() {
      filtered = null;
      if (layer) layer.hidden = true;
      ctx?.clearRect(0,0,overlay.width,overlay.height);
      prevTime = null;
    }
    function release() {
      cancelAnimationFrame(frameId);
      controller?.abort();
      // A lost graphics context must not prevent the caller stopping the stream.
      try { detector?.close(); } catch {}
      detector = null;
      reset();
    }
    function failed() {
      release();
      guitar.hidden = flip.hidden = true;
      retry.hidden = false;
      tell(t("Preview only. Check your connection and use a browser with WebGL to track hands.",
        "Hiện chỉ xem được camera. Kiểm tra kết nối và dùng trình duyệt hỗ trợ WebGL để theo dõi tay nhé."));
    }
    function draw(now,hands,width,height) {
      const pose = placement(hands,side,width);
      // Smooth the instrument separately so individual fingertips can still
      // move at full speed. Hold through a blink, then drop a stale position.
      if (pose) {
        const blend = filtered ? 1-Math.exp(-(now-seenAt)/105) : 1;
        if (!filtered) filtered=pose;
        else for (const k of Object.keys(pose)) filtered[k] += blend*(pose[k]-filtered[k]);
        seenAt = now;
      } else if (now-seenAt>250) filtered = null;
      const show = visible && filtered && model;
      if (layer) layer.hidden = !show;
      if (show) {
        const p = filtered;
        if (rendition) rendition.draw(p,side,width,height);
        else {
          // Keep the hand-guided front view if the second WebGL context is
          // not available, e.g. mobile browsers with strict GPU limits.
          ctx.save();
          ctx.translate(p.x,p.y);
          ctx.rotate(-p.angle);
          ctx.scale(side*p.size*Math.cos(p.yaw),p.size*Math.cos(p.tilt));
          ctx.globalAlpha=.68;
          ctx.drawImage(model.surface,-180,-137,740,274);
          ctx.restore();
        }
      }
      skeleton(ctx,hands,side);
      if (!hands.length) tell(t("Show both hands and keep your wrists in view.","Đưa cả hai bàn tay và cổ tay vào khung hình nhé."));
      else if (hands.length===1) tell(t("One hand in view. Bring the other hand into the frame.","Đã thấy một tay. Đưa tay kia vào khung hình nhé."));
      else if (visible && !pose) tell(t("Move your hands apart to position the instrument.","Tách hai tay ra để đặt mô hình đàn nhé."));
      else tell(t("Aqua marks your fretting hand. Pink marks your picking hand.",
        "Tay bấm màu xanh ngọc, tay gảy màu hồng."));
    }
    function update(now) {
      if (!active || !detector) return;
      const w = video.videoWidth, h = video.videoHeight;
      if (w && h && video.readyState>=2 && now-lastFrame>=55 && video.currentTime!==prevTime) {
        lastFrame=now;
        prevTime=video.currentTime;
        if (overlay.width!==w || overlay.height!==h) {
          overlay.width=w;
          overlay.height=h;
          filtered=null;
        }
        ctx.clearRect(0,0,w,h);
        try {
          const result = detector.detectForVideo(video,now);
          draw(now,project(result.landmarks,w,h),w,h);
        } catch { failed(); return; }
      }
      frameId=requestAnimationFrame(update);
    }
    async function start() {
      retry.hidden = guitar.hidden = flip.hidden = true;
      const {signal} = controller = new AbortController();
      tell(t("Loading hand tracking on this device…","Đang tải bộ nhận diện tay trên thiết bị…"));
      try {
        const loaded = await loadDetector(signal);
        if (!active || signal.aborted) { loaded?.close(); return; }
        detector=loaded;
        if (!ctx) throw new Error("Canvas unavailable");
        if (!model) model = guitarModel(instrument,strings);
        if (!layer && typeof WebGL2RenderingContext!=="undefined") {
          layer = el("canvas",{class:"ht-guitar","aria-hidden":"true"});
          frame.insertBefore(layer,overlay);
          try {
            const three = await import("./assets/tracking/guitar-renderer.js");
            if (!active) return;
            rendition = build3D(three,layer,model);
          } catch { layer.remove(); layer=null; }
        }
        if (!active || signal.aborted) return;
        guitar.hidden = flip.hidden = false;
        frameId = requestAnimationFrame(update);
      } catch { if (active && !signal.aborted) failed(); }
    }
    // Avoid initializing the engine until the camera has a real frame.
    if (video.readyState>=2 && video.videoWidth) start();
    else {
      tell(t("Waiting for the first frame…","Đang chờ hình ảnh từ camera…"));
      video.addEventListener("loadeddata",start,{once:true});
    }
    return {stop() {
      if (!active) return;
      active=false;
      video.removeEventListener("loadeddata",start);
      release();
      try { rendition?.stop(); } catch {}
      rendition = model = null;
      if (video.parentNode===frame && frame.parentNode===host) host.insertBefore(video,frame);
      frame.remove();
      info.remove();
    }};
  }
  function preview(instrument, strings, hand) {
    if (typeof Path2D==="undefined") return null;
    const canvas = guitarModel(instrument,strings).surface;
    canvas.className = "ht-poster";
    canvas.dataset.flipped = String(hand!=="left");
    canvas.setAttribute("aria-hidden","true");
    return canvas;
  }
  return {attach,preview};
})();
