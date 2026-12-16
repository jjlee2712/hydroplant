#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include "secrets.h"

// ── EMQX broker ──────────────────────────────────────────
const char* MQTT_HOST     = "ad4221f8.ala.asia-southeast1.emqxsl.com";
const int   MQTT_PORT     = 8883;
const char* MQTT_USER     = "esp32-device1";
const char* MQTT_CLIENT   = "esp32-device1";

// ── MQTT topics ───────────────────────────────────────────
const char* TOPIC_COMMAND   = "plants/device1/command";
const char* TOPIC_STATUS    = "plants/device1/status";
const char* TOPIC_HEARTBEAT = "plants/device1/heartbeat";

// ── Hardware ──────────────────────────────────────────────
const int RELAY_PIN   = 26;
const int MAX_RUN_MS  = 60000; // safety cap: 60 seconds

WiFiClientSecure wifiClient;
PubSubClient     mqtt(wifiClient);

unsigned long lastHeartbeat = 0;
unsigned long startTime     = millis();

// ─────────────────────────────────────────────────────────
void connectWifi() {
  Serial.print("Connecting to Wi-Fi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println(" connected");
}

void connectMqtt() {
  wifiClient.setInsecure(); // skip cert verification for now
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(onMessage);

  Serial.print("Connecting to MQTT");
  while (!mqtt.connected()) {
    if (mqtt.connect(MQTT_CLIENT, MQTT_USER, MQTT_PASSWORD)) {
      Serial.println(" connected");
      mqtt.subscribe(TOPIC_COMMAND);
    } else {
      Serial.print(" retry (");
      Serial.print(mqtt.state());
      Serial.println(")");
      delay(3000);
    }
  }
}

void onMessage(char* topic, byte* payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  Serial.println("Received: " + msg);

  StaticJsonDocument<128> doc;
  if (deserializeJson(doc, msg) != DeserializationError::Ok) return;

  String action = doc["action"] | "";
  if (action != "water") return;

  int seconds = doc["seconds"] | 10;
  int runMs   = constrain(seconds * 1000, 1000, MAX_RUN_MS);

  Serial.printf("Watering for %d ms\n", runMs);
  digitalWrite(RELAY_PIN, HIGH);
  delay(runMs);
  digitalWrite(RELAY_PIN, LOW);
  Serial.println("Done");

  // report back
  StaticJsonDocument<64> status;
  status["state"] = "done";
  status["ranMs"] = runMs;
  char buf[64];
  serializeJson(status, buf);
  mqtt.publish(TOPIC_STATUS, buf);
}

void sendHeartbeat() {
  StaticJsonDocument<64> hb;
  hb["uptime"] = (millis() - startTime) / 1000;
  hb["rssi"]   = WiFi.RSSI();
  char buf[64];
  serializeJson(hb, buf);
  mqtt.publish(TOPIC_HEARTBEAT, buf);
}

// ─────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, LOW);

  connectWifi();
  connectMqtt();
}

void loop() {
  if (!mqtt.connected()) connectMqtt();
  mqtt.loop();

  if (millis() - lastHeartbeat > 30000) {
    sendHeartbeat();
    lastHeartbeat = millis();
  }
}
