package com.travelassistant.profile.entity;

import java.time.LocalDate;

import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import org.springframework.data.neo4j.core.schema.Property;
import org.springframework.data.neo4j.core.support.UUIDStringGenerator;

import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Node("user_profile")
public class UserProfile {
    @Id
    @GeneratedValue(generatorClass = UUIDStringGenerator.class)
    String id;

    @Property("userId")
    String userId;

    String avatar;

    String username;
    String email;

    String firstName;
    String lastName;
    LocalDate dob;
    String city;

    // GOVERNMENT: province phạm vi được ADMIN phân công (không tự sửa qua self-service update)
    String assignedProvince;

    // BUSINESS: hồ sơ doanh nghiệp, tự sửa qua update-my-profile
    String businessName;
    String businessDescription;
}
