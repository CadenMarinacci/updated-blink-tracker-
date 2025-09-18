function setup() {
  createCanvas(400, 400);
}

function draw() {
  background(220);
}let stars = [];
let zoom = 0.5; // initial close-up
let offsetX = 0, offsetY = 0;
let draggingGalaxy = false;
let draggingTimeline = false;
let prevMouseX, prevMouseY;
let rotationX = 0;
let rotationY = 0;

let lastBlinkTime = 0;
let averageBlinksPerMinute = 15;
let blinkInterval = 60000 / averageBlinksPerMinute;
let totalBlinksYear = 10000000;
let remainingBlinks, initialBlinks;

let selectedMonth, selectedDay;
let months = [
  {name:'Jan',days:31},{name:'Feb',days:28},{name:'Mar',days:31},
  {name:'Apr',days:30},{name:'May',days:31},{name:'Jun',days:30},
  {name:'Jul',days:31},{name:'Aug',days:31},{name:'Sep',days:30},
  {name:'Oct',days:31},{name:'Nov',days:30},{name:'Dec',days:31},
];

function setup() {
  createCanvas(windowWidth, windowHeight);
  frameRate(60);
  colorMode(HSB, 360, 255, 255, 255);

  let today = new Date();
  selectedMonth = today.getMonth();
  selectedDay = today.getDate();

  resetGalaxy();
}

function resetGalaxy() {
  stars = [];
  let dayOfYear = getDayOfYear(selectedMonth, selectedDay);
  remainingBlinks = totalBlinksYear * (1 - dayOfYear / 365);
  initialBlinks = remainingBlinks;

  let starCount = min(8000, remainingBlinks);
  for (let i = 0; i < starCount; i++) {
    let arm = int(random(4));
    let radius = random(50, 1500);
    let angle = radius / 250 + arm * PI / 2 + random(-0.2, 0.2);
    let size = random(2, 4);
    let brightness = random(220, 255);
    let saturation = random(200, 255);
    let hue = map(radius, 0, 1500, 200, 280);
    let depth = random(-1, 1);
    stars.push({baseRadius: radius, angle, size, brightness, saturation, hue, alpha: 255, depth});
  }
  stars.sort((a,b)=>b.baseRadius - a.baseRadius);
}

function draw() {
  let dayOfYear = getDayOfYear(selectedMonth, selectedDay);
  let yearProgress = dayOfYear / 365;
  background(map(yearProgress, 0, 1, 20, 5));

  // Update blinks
  if (millis() - lastBlinkTime > blinkInterval && remainingBlinks > 0) {
    remainingBlinks--;
    lastBlinkTime = millis();
  }

  let radiusScale = 1 - yearProgress;
  let hueShift = map(yearProgress, 0, 1, 0, 60);
  let blinkRatio = remainingBlinks / initialBlinks;

  push();
  translate(width/2 + offsetX, height/2 + offsetY);
  rotate(-frameCount * 0.001); // clockwise

  for (let s of stars) {
    if (s.baseRadius > radiusScale * 1500) continue;

    // Fade and shrink stars based on remaining blinks
    s.alpha = map(s.baseRadius, 0, radiusScale*1500, 255 * blinkRatio, 50, true);
    let starSize = s.size * blinkRatio;

    fill((s.hue + hueShift) % 360, s.saturation, s.brightness, s.alpha);

    let x = cos(s.angle) * s.baseRadius;
    let y = sin(s.angle) * s.baseRadius;

    if (draggingGalaxy && zoom > 0.5) {
      let cosY = cos(rotationY);
      let sinY = sin(rotationY);
      let cosX = cos(rotationX);
      let sinX = sin(rotationX);

      let x3 = x * cosY - s.depth * sinY;
      let z3 = x * sinY + s.depth * cosY;
      let y3 = y * cosX - z3 * sinX;
      let zFinal = y * sinX + z3 * cosX;
      let perspective = map(zFinal, -2, 2, 1.2, 0.8);
      ellipse(x3 * perspective, y3 * perspective, starSize * 1.3 * perspective, starSize * 1.3 * perspective);
    } else {
      ellipse(x, y, starSize * 1.3, starSize * 1.3);
    }
  }
  pop();

  drawTimeline();

  fill(255);
  textSize(max(16, width / 50));
  textAlign(CENTER);
  text(`Blinks remaining ${months[selectedMonth].name} ${selectedDay}: ${remainingBlinks}`, width / 2, max(60, width / 25));
}

// Timeline
function drawTimeline() {
  let totalDays = 365;
  let lineY = 30, margin = 40;
  stroke(180, 255, 255);
  strokeWeight(4);
  line(margin, lineY, width - margin, lineY);
  noStroke();

  let dayOfYear = getDayOfYear(selectedMonth, selectedDay);
  let posX = map(dayOfYear, 1, totalDays, margin, width - margin);
  fill(50, 255, 255);
  ellipse(posX, lineY, 18, 18);

  fill(255);
  textSize(12);
  textAlign(CENTER, TOP);
  let accumDays = 0;
  for (let m = 0; m < months.length; m++) {
    accumDays += months[m].days;
    let monthX = map(accumDays, 1, totalDays, margin, width - margin);
    text(months[m].name, monthX, lineY + 10);
  }
}

function updateDateFromX(x) {
  let totalDays = 365;
  let day = floor(map(x, 40, width - 40, 1, totalDays));
  day = constrain(day, 1, totalDays);
  let { month, dayOfMonth } = dayOfYearToDate(day);
  selectedMonth = month;
  selectedDay = dayOfMonth;
  resetGalaxy();
}

function mousePressed() {
  let lineY = 30;
  if (abs(mouseY - lineY) < 20) {
    draggingTimeline = true;
    updateDateFromX(mouseX);
    return;
  }

  let dx = mouseX - width / 2 - offsetX;
  let dy = mouseY - height / 2 - offsetY;
  if (sqrt(dx*dx + dy*dy) < 400) draggingGalaxy = true;

  prevMouseX = mouseX;
  prevMouseY = mouseY;
}

function mouseDragged() {
  if (draggingTimeline) {
    updateDateFromX(mouseX);
    return;
  }
  if (draggingGalaxy) {
    let dx = mouseX - prevMouseX;
    let dy = mouseY - prevMouseY;
    rotationY += dx * 0.01;
    rotationX += dy * 0.01;
    prevMouseX = mouseX;
    prevMouseY = mouseY;
  }
}

function mouseReleased() {
  draggingTimeline = false;
  draggingGalaxy = false;
}

function mouseWheel(event) {
  let zoomFactor = 1.05;
  if (event.delta > 0) zoom /= zoomFactor; // zoom out
  else zoom *= zoomFactor; // zoom in
  zoom = constrain(zoom, 0.05, 20);
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function getDayOfYear(month, day) {
  let dayOfYear = day;
  for (let i=0; i<month; i++) dayOfYear += months[i].days;
  return dayOfYear;
}

function dayOfYearToDate(dayOfYear) {
  let m = 0;
  while(dayOfYear > months[m].days){
    dayOfYear -= months[m].days;
    m++;
  }
  return { month: m, dayOfMonth: dayOfYear };
}
