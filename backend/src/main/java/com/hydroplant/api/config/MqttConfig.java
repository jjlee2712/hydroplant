package com.hydroplant.api.config;

import com.hydroplant.api.model.WateringLog;
import com.hydroplant.api.repository.WateringLogRepository;
import org.eclipse.paho.client.mqttv3.*;
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Instant;

@Configuration
public class MqttConfig {

    @Value("${mqtt.broker}")
    private String brokerUrl;

    @Value("${mqtt.username}")
    private String username;

    @Value("${mqtt.password}")
    private String password;

    @Value("${mqtt.client-id}")
    private String clientId;

    @Value("${mqtt.topic.status}")
    private String statusTopic;

    @Value("${mqtt.topic.heartbeat}")
    private String heartbeatTopic;

    @Bean
    public MqttClient mqttClient(WateringLogRepository repo) throws MqttException {
        MqttClient client = new MqttClient(brokerUrl, clientId, new MemoryPersistence());

        MqttConnectOptions options = new MqttConnectOptions();
        options.setUserName(username);
        options.setPassword(password.toCharArray());
        options.setCleanSession(true);
        options.setAutomaticReconnect(true);

        client.setCallback(new MqttCallback() {
            @Override
            public void connectionLost(Throwable cause) {
                System.err.println("MQTT connection lost: " + cause.getMessage());
            }

            @Override
            public void messageArrived(String topic, MqttMessage message) {
                String payload = new String(message.getPayload());
                System.out.println("MQTT [" + topic + "]: " + payload);

                if (topic.equals(statusTopic) && payload.contains("\"done\"")) {
                    WateringLog log = new WateringLog();
                    log.setTimestamp(Instant.now());
                    log.setStatus("done");
                    // parse ranMs from payload if present
                    int seconds = 0;
                    if (payload.contains("ranMs")) {
                        try {
                            int start = payload.indexOf("ranMs") + 7;
                            int end = payload.indexOf("}", start);
                            seconds = (int) (Long.parseLong(payload.substring(start, end).trim()) / 1000);
                        } catch (Exception ignored) {}
                    }
                    log.setDurationSeconds(seconds);
                    repo.save(log);
                }
            }

            @Override
            public void deliveryComplete(IMqttDeliveryToken token) {}
        });

        client.connect(options);
        client.subscribe(statusTopic);
        client.subscribe(heartbeatTopic);

        return client;
    }
}
