(() => {
  const get = id => document.getElementById(id);
  const light = get('light'), canvas = get('fan'), ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let duty = 0, angle = 0, last = 0, blocked = false, visible = false, frame = 0;
  function update() {
    const value = Number(light.value);
    duty = Math.floor(value / 4);
    blocked = value < 300;
    get('reading').textContent = value + ' / 1023';
    get('pwm').textContent = duty + ' / 255';
    get('speed').textContent = Math.round(duty / 255 * 100) + '%';
    get('buzzer').textContent = blocked ? 'On' : 'Off';
    get('rgb').textContent = blocked ? 'Red' : 'Green';
    get('state').textContent = blocked ? 'Sensor covered · red LED' : 'Sensor clear · green LED';
    get('led').classList.toggle('blocked', blocked);
    if (motion.matches) draw();
  }
  light.addEventListener('input', update);
  get('cover').addEventListener('click', () => { light.value = 120; update(); });
  get('uncover').addEventListener('click', () => { light.value = 950; update(); });
  const w = 720, h = 480, cx = 353, cy = 228;
  function ellipse(x, y, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI*2); ctx.fillStyle = fill; ctx.fill();
  }
  function grad(x0,y0,x1,y1,stops) {
    const g = ctx.createLinearGradient(x0,y0,x1,y1);
    stops.forEach(([at,color])=>g.addColorStop(at,color)); return g;
  }
  function radial(x,y,r,stops) {
    const g=ctx.createRadialGradient(x,y,2,x,y,r);
    stops.forEach(([at,color])=>g.addColorStop(at,color));return g;
  }
  function draw() {
    if (!ctx) return;
    ctx.clearRect(0,0,w,h);
    // Low-profile motor mounting bracket and contact shadow.
    ellipse(cx+21,398,181,21,'#22242620');
    ctx.fillStyle=grad(0,337,0,395,[[0,'#959595'],[.5,'#5b5b5b'],[1,'#333333']]);
    ctx.beginPath();ctx.roundRect(cx-100,340,200,46,9);ctx.fill();
    ctx.fillStyle='#404040';ctx.fillRect(cx-70,312,140,42);
    // Cylindrical brushed-metal motor behind the rotor.
    ellipse(cx+12,cy+12,98,100,'#191919');
    ellipse(cx+7,cy+6,95,98,grad(cx-100,cy-104,cx+100,cy+108,[[0,'#e8e8e8'],[.22,'#959595'],[.52,'#5d5d5d'],[.8,'#cbcbcb'],[1,'#606060']]));
    ellipse(cx,cy,91,91,radial(cx-30,cy-36,157,[[0,'#f2f2f2'],[.48,'#b2b2b2'],[.8,'#777777'],[1,'#3b3b3b']]));
    for(let i=0;i<6;i++){const a=i*Math.PI/3;ellipse(cx+76*Math.cos(a),cy+76*Math.sin(a),4.5,4.5,'#454545')}
    // Four swept, translucent blue-grey fan blades with glossy bevels.
    ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.shadowColor='#101010a0';ctx.shadowBlur=11;ctx.shadowOffsetY=7;
    for(let i=0;i<4;i++){
      ctx.save();ctx.rotate(i*Math.PI/2);
      ctx.beginPath();ctx.moveTo(12,-17);ctx.bezierCurveTo(30,-68,42,-128,83,-151);ctx.bezierCurveTo(105,-159,144,-139,147,-116);ctx.bezierCurveTo(151,-86,128,-48,88,-29);ctx.bezierCurveTo(60,-16,32,-12,12,5);ctx.closePath();
      ctx.fillStyle=grad(12,-10,132,-145,[[0,'#686868'],[.25,'#a1a1a1'],[.55,'#d0d0d0'],[.83,'#8f8f8f'],[1,'#565656']]);ctx.fill();
      ctx.shadowBlur=0;ctx.strokeStyle='#cacaca9c';ctx.lineWidth=1.5;ctx.stroke();
      ctx.beginPath();ctx.moveTo(31,-35);ctx.bezierCurveTo(74,-68,99,-94,119,-128);ctx.strokeStyle='#ededed39';ctx.lineWidth=2;ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ellipse(cx+3,cy+6,38,38,'#2d2d2d');ellipse(cx,cy,37,37,radial(cx-12,cy-14,60,[[0,'#ececec'],[.23,'#ababab'],[.67,'#616161'],[1,'#363636']]));
    ellipse(cx,cy,14,14,grad(cx-15,cy-15,cx+15,cy+15,[[0,'#f3f3f3'],[.48,'#979797'],[1,'#484848']]));ellipse(cx,cy,5,5,'#434343');
  }
  function wake() { if (visible && !motion.matches && !frame) frame = requestAnimationFrame(tick); }
  function tick(now) {
    frame = 0;
    if (last) angle += Math.min(now-last,60)/1000 * (duty/255) * 13;
    last = now; draw(); wake();
  }
  update(); draw();
  motion.addEventListener('change', wake);
  // Only animate while the fan is on screen.
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; wake(); }).observe(canvas);
})();
