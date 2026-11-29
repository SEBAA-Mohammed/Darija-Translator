# Multi-stage Dockerfile for Spring Boot backend
# Build stage
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# Copy Maven wrapper and pom
COPY mvnw .
COPY .mvn .mvn
COPY pom.xml .

# Download dependencies (cache layer)
RUN ./mvnw dependency:go-offline -B

# Copy source code
COPY src src

# Package application
RUN ./mvnw -B package -DskipTests

# Runtime stage
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S -g 10001 spring \
    && adduser -S -u 10001 -G spring spring \
    && mkdir -p /app/data \
    && chown spring:spring /app/data

COPY --from=build --chown=spring:spring /app/target/*.jar app.jar

EXPOSE 8080
USER spring
ENTRYPOINT ["java", "-jar", "app.jar"]
