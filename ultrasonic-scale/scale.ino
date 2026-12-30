void setup() {
  pinMode(2, OUTPUT);
  pinMode(3, INPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  digitalWrite(2, LOW);
  delayMicroseconds(2);
  digitalWrite(2, HIGH);
  delayMicroseconds(10);
  digitalWrite(2, LOW);

  int count = 0;
  for (int i = 0; i < 400; i++) {
    if (digitalRead(3) == HIGH) {
      count = count + 1;
    }
    delayMicroseconds(10);
  }

  if (count < 20) {
    tone(8, 523);
  } else if (count < 40) {
    tone(8, 494);
  } else if (count < 60) {
    tone(8, 440);
  } else if (count < 80) {
    tone(8, 392);
  } else if (count < 100) {
    tone(8, 349);
  } else if (count < 120) {
    tone(8, 330);
  } else if (count < 140) {
    tone(8, 294);
  } else if (count < 160) {
    tone(8, 262);
  } else {
    noTone(8);
  }

  delay(50);
}
