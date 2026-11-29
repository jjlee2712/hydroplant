package com.hydroplant.api.controller;

import com.hydroplant.api.repository.WateringLogRepository;
import org.eclipse.paho.client.mqttv3.MqttClient;
import org.eclipse.paho.client.mqttv3.MqttMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class WaterController {

    private final MqttClient mqttClient;
    private final WateringLogRepository repo;

    @Value("${mqtt.topic.command}")
    private String commandTopic;

    public WaterController(MqttClient mqttClient, WateringLogRepository repo) {
        this.mqttClient = mqttClient;
        this.repo = repo;
    }

    @PostMapping("/water")
    public ResponseEntity<?> water(@RequestBody Map<String, Integer> body) {
        int seconds = body.getOrDefault("seconds", 10);
        if (seconds < 1 || seconds > 300) {
            return ResponseEntity.badRequest().body(Map.of("error", "Duration must be 1–300 seconds"));
        }

        try {
            String payload = "{\"action\":\"water\",\"seconds\":" + seconds + "}";
            MqttMessage msg = new MqttMessage(payload.getBytes());
            msg.setQos(1);
            mqttClient.publish(commandTopic, msg);
            return ResponseEntity.ok(Map.of("success", true, "message", "Command sent for " + seconds + "s"));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to publish MQTT command"));
        }
    }

    @GetMapping("/status")
    public ResponseEntity<?> status() {
        var log = repo.findTop10ByOrderByTimestampDesc();
        return ResponseEntity.ok(Map.of(
            "device", Map.of("online", mqttClient.isConnected()),
            "log", log
        ));
    }
}
