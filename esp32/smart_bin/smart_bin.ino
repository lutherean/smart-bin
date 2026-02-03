#include <WiFi.h>
#include <PubSubClient.h>

#define TRIG_PIN 5
#define ECHO_PIN 18

const char* ssid = "YOUR_WIFI";
const char* password = "YOUR_PASSWORD";

const char* mqtt_server = "BROKER_IP"; // e.g. 192.168.1.10
const int mqtt_port = 1883;
const char* topic = "smartbin/BIN01/data";

WiFiClient espClient;
PubSubClient client(espClient);

const int BIN_HEIGHT = 100; // cm

void setup_wifi() {
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }
}

long getDistance() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);

  long duration = pulseIn(ECHO_PIN, HIGH);
  long distance = duration * 0.034 / 2;
  return distance;
}

void reconnect() {
  while (!client.connected()) {
    client.connect("ESP32_BIN01");
  }
}

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);

  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  long distance = getDistance();
  int filled = BIN_HEIGHT - distance;
  int fillPercent = (filled * 100) / BIN_HEIGHT;

  if (fillPercent < 0) fillPercent = 0;
  if (fillPercent > 100) fillPercent = 100;

  String payload = "{";
  payload += "\"bin_id\":\"BIN01\",";
  payload += "\"fill_level\":" + String(fillPercent);
  payload += "}";

  client.publish(topic, payload.c_str());
  delay(5000); // send every 5 seconds
}
