package com.kisanconnect;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class KisanConnectApplication {
    public static void main(String[] args) { SpringApplication.run(KisanConnectApplication.class, args); }
}
