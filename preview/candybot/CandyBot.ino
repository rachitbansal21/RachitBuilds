#include <Stepper.h>
#include <LiquidCrystal.h>

Stepper myStepper(2048, A1, A3, A2, A4);
LiquidCrystal lcd(12, 11, 5, 4, 3, 2);

void setup() {
  pinMode(7, INPUT);
  myStepper.setSpeed(10);
  lcd.begin(0, 0);
  lcd.print("Insert quarter: ");

}

void loop() {
  if (digitalRead(7) == HIGH) {
   lcd.setCursor(0, 0);
    lcd.print("Enjoy your candy");
    myStepper.step(256);
    delay(1000);
    lcd.setCursor(0, 0);
    lcd.clear();
  lcd.print("Insert quarter:");

  }
}
