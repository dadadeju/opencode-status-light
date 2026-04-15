#include <Arduino.h>
#include <math.h>

namespace {
constexpr unsigned long kHeartbeatMs = 1000;
constexpr unsigned long kBreathPeriodMs = 2200;
constexpr int kPwmRange = 1023;
constexpr int kMaxBrightness = kPwmRange / 2;

bool gBusy = false;
unsigned long gLastHeartbeatMs = 0;

void setLedOff() {
  analogWrite(LED_BUILTIN, kPwmRange);
}

void setBusy(bool busy) {
  gBusy = busy;
  if (!gBusy) {
    setLedOff();
  }
}

void updateBreathingLed() {
  if (!gBusy) {
    return;
  }

  float phase = (2.0f * PI * (millis() % kBreathPeriodMs)) / kBreathPeriodMs;
  float eased = (1.0f - cosf(phase)) * 0.5f;
  int duty = static_cast<int>(eased * kMaxBrightness);

  // NodeMCU's built-in LED is active-low, so invert the PWM duty.
  analogWrite(LED_BUILTIN, kPwmRange - duty);
}

void handleCommand(String command) {
  command.trim();
  command.toUpperCase();

  if (command == "BUSY") {
    setBusy(true);
    Serial.println("ACK BUSY");
    return;
  }

  if (command == "IDLE") {
    setBusy(false);
    Serial.println("ACK IDLE");
    return;
  }

  if (command == "PING") {
    Serial.println("PONG");
  }
}
}  // namespace

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  analogWriteRange(kPwmRange);
  setBusy(false);

  Serial.begin(115200);
  Serial.setTimeout(20);
  delay(50);
  Serial.println("STATUS_LIGHT READY");
}

void loop() {
  if (Serial.available()) {
    handleCommand(Serial.readStringUntil('\n'));
  }

  updateBreathingLed();

  unsigned long now = millis();
  if (now - gLastHeartbeatMs >= kHeartbeatMs) {
    gLastHeartbeatMs = now;
    Serial.print("HEARTBEAT ");
    Serial.println(gBusy ? "BUSY" : "IDLE");
  }
}
