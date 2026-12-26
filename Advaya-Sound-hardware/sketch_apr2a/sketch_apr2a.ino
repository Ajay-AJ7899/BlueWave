#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// LCD setup
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Ultrasonic pins
#define TRIG 5
#define ECHO 18

long duration;
float distance;

// Frequency variables
int count = 0;
unsigned long startTime = 0;

void setup() {
  Serial.begin(115200);

  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);

  // ESP32 I2C pins
  Wire.begin(21, 22);

  lcd.init();
  lcd.backlight();

  lcd.setCursor(0, 0);
  lcd.print("System Starting");
  delay(2000);
  lcd.clear();

  startTime = millis();
}

void loop() {
  // --- Trigger ultrasonic pulse ---
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);

  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);

  digitalWrite(TRIG, LOW);

  // --- Read echo ---
  duration = pulseIn(ECHO, HIGH);

  // --- Calculate distance ---
  distance = duration * 0.034 / 2;

  // --- Count events (object close) ---
  if (distance > 0 && distance < 10) {
    count++;
  }

  // --- Every 1 second calculate frequency ---
  if (millis() - startTime >= 1000) {

    int frequency = count; // events per second

    // Serial output
    Serial.print("Distance: ");
    Serial.print(distance);
    Serial.print(" cm | Frequency: ");
    Serial.print(frequency);
    Serial.println(" events/sec");

    // LCD Display
    lcd.clear();

    lcd.setCursor(0, 0);
    lcd.print("Dist:");
    lcd.print(distance, 1);
    lcd.print("cm");

    lcd.setCursor(0, 1);
    lcd.print("Freq:");
    lcd.print(frequency);
    lcd.print("/s");

    // Reset for next cycle
    count = 0;
    startTime = millis();
  }

  delay(100); // small delay for stability
}