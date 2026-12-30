(() => {
  const get = id => document.getElementById(id);
  const light = get('light'), canvas = get('fan'), ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let duty = 0, angle = 0, last = 0, blocked = false;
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
    ctx.fillStyle=radial(cx,cy,430,[[0,'#43555e'],[.62,'#23323a'],[1,'#18252b']]);
    ctx.fillRect(0,0,w,h);
    // Low-profile motor mounting bracket and contact shadow.
    ellipse(cx+21,398,181,21,'#0e171d90');
    ctx.fillStyle=grad(0,337,0,395,[[0,'#8b979c'],[.5,'#4e5e68'],[1,'#29353c']]);
    ctx.beginPath();ctx.roundRect(cx-100,340,200,46,9);ctx.fill();
    ctx.fillStyle='#34434b';ctx.fillRect(cx-70,312,140,42);
    // Cylindrical brushed-metal motor behind the rotor.
    ellipse(cx+12,cy+12,98,100,'#101b20');
    ellipse(cx+7,cy+6,95,98,grad(cx-100,cy-104,cx+100,cy+108,[[0,'#e4e9e9'],[.22,'#89979e'],[.52,'#4e6069'],[.8,'#c2cdd1'],[1,'#52636a']]));
    ellipse(cx,cy,91,91,radial(cx-30,cy-36,157,[[0,'#eef3f2'],[.48,'#a8b4ba'],[.8,'#6b7980'],[1,'#2c3e47']]));
    for(let i=0;i<6;i++){const a=i*Math.PI/3;ellipse(cx+76*Math.cos(a),cy+76*Math.sin(a),4.5,4.5,'#364850')}
    // Four swept, translucent blue-grey fan blades with glossy bevels.
    ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.shadowColor='#0b1116a0';ctx.shadowBlur=11;ctx.shadowOffsetY=7;
    for(let i=0;i<4;i++){
      ctx.save();ctx.rotate(i*Math.PI/2);
      ctx.beginPath();ctx.moveTo(12,-17);ctx.bezierCurveTo(30,-68,42,-128,83,-151);ctx.bezierCurveTo(105,-159,144,-139,147,-116);ctx.bezierCurveTo(151,-86,128,-48,88,-29);ctx.bezierCurveTo(60,-16,32,-12,12,5);ctx.closePath();
      ctx.fillStyle=grad(12,-10,132,-145,[[0,'#576c77'],[.25,'#8da6b0'],[.55,'#c1d3d8'],[.83,'#7e939c'],[1,'#425a65']]);ctx.fill();
      ctx.shadowBlur=0;ctx.strokeStyle='#bbced49c';ctx.lineWidth=1.5;ctx.stroke();
      ctx.beginPath();ctx.moveTo(31,-35);ctx.bezierCurveTo(74,-68,99,-94,119,-128);ctx.strokeStyle='#e2f0f239';ctx.lineWidth=2;ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ellipse(cx+3,cy+6,38,38,'#1d3039');ellipse(cx,cy,37,37,radial(cx-12,cy-14,60,[[0,'#e8edef'],[.23,'#9faeb6'],[.67,'#52646e'],[1,'#263942']]));
    ellipse(cx,cy,14,14,grad(cx-15,cy-15,cx+15,cy+15,[[0,'#eef5f4'],[.48,'#879ba5'],[1,'#354c57']]));ellipse(cx,cy,5,5,'#354651');
  }
  function tick(now) {
    if (last && !motion.matches) angle += Math.min(now-last,60)/1000 * (duty/255) * 13;
    last=now; if (!motion.matches) draw(); requestAnimationFrame(tick);
  }
  update(); draw(); requestAnimationFrame(tick);
})();
