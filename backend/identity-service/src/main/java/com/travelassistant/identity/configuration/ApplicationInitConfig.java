package com.travelassistant.identity.configuration;

import java.util.HashSet;
import java.util.List;

import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.travelassistant.identity.constant.PredefinedRole;
import com.travelassistant.identity.entity.Role;
import com.travelassistant.identity.entity.User;
import com.travelassistant.identity.repository.RoleRepository;
import com.travelassistant.identity.repository.UserRepository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;

@Configuration
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ApplicationInitConfig {

    PasswordEncoder passwordEncoder;

    @NonFinal
    static final String ADMIN_USER_NAME = "admin";

    @NonFinal
    static final String ADMIN_PASSWORD = "admin";

    private static final List<String[]> PREDEFINED_ROLES = List.of(
            new String[] {PredefinedRole.USER_ROLE, "User role"},
            new String[] {PredefinedRole.GOVERNMENT_ROLE, "Government tourism authority role"},
            new String[] {PredefinedRole.BUSINESS_ROLE, "Tourism business role"},
            new String[] {PredefinedRole.ADMIN_ROLE, "Admin role"});

    @Bean
    @ConditionalOnProperty(
            prefix = "spring",
            value = "datasource.driverClassName",
            havingValue = "com.mysql.cj.jdbc.Driver")
    ApplicationRunner applicationRunner(UserRepository userRepository, RoleRepository roleRepository) {
        log.info("Initializing application.....");
        return args -> {
            // Idempotent: seeds any predefined role that doesn't exist yet, independent of
            // whether the bootstrap admin user already exists (so adding a new role later
            // still gets created on existing databases).
            for (String[] role : PREDEFINED_ROLES) {
                if (roleRepository.findById(role[0]).isEmpty()) {
                    roleRepository.save(
                            Role.builder().name(role[0]).description(role[1]).build());
                    log.info("Seeded role {}", role[0]);
                }
            }

            if (userRepository.findByUsername(ADMIN_USER_NAME).isEmpty()) {
                Role adminRole =
                        roleRepository.findById(PredefinedRole.ADMIN_ROLE).orElseThrow();

                var roles = new HashSet<Role>();
                roles.add(adminRole);

                User user = User.builder()
                        .username(ADMIN_USER_NAME)
                        .emailVerified(true)
                        .enabled(true)
                        .password(passwordEncoder.encode(ADMIN_PASSWORD))
                        .roles(roles)
                        .build();

                userRepository.save(user);
                log.warn("admin user has been created with default password: admin, please change it");
            }
            log.info("Application initialization completed .....");
        };
    }
}
