package org.ms.backend.user;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.Optional;

@Repository
public class UserRepository {

    private final JdbcTemplate jdbcTemplate;

    private final RowMapper<User> userRowMapper = (rs, rowNum) -> new User(
            rs.getLong("id"),
            rs.getString("username"),
            rs.getString("password_hash"),
            rs.getString("roles"),
            rs.getInt("enabled") == 1,
            rs.getString("created_at")
    );

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public Optional<User> findByUsername(String username) {
        if (username == null || username.isBlank()) {
            return Optional.empty();
        }
        String sql = "SELECT id, username, password_hash, roles, enabled, created_at FROM users WHERE username = ? COLLATE NOCASE";
        try {
            User user = jdbcTemplate.queryForObject(sql, userRowMapper, username.trim());
            return Optional.ofNullable(user);
        } catch (EmptyResultDataAccessException ex) {
            return Optional.empty();
        }
    }

    public boolean existsByUsername(String username) {
        if (username == null || username.isBlank()) {
            return false;
        }
        String sql = "SELECT COUNT(1) FROM users WHERE username = ? COLLATE NOCASE";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, username.trim());
        return count != null && count > 0;
    }

    public User save(User user) {
        if (user.id() == null) {
            String sql = "INSERT INTO users (username, password_hash, roles, enabled, created_at) VALUES (?, ?, ?, ?, ?)";
            KeyHolder keyHolder = new GeneratedKeyHolder();

            jdbcTemplate.update(connection -> {
                PreparedStatement ps = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS);
                ps.setString(1, user.username());
                ps.setString(2, user.passwordHash());
                ps.setString(3, user.roles());
                ps.setInt(4, user.enabled() ? 1 : 0);
                ps.setString(5, user.createdAt());
                return ps;
            }, keyHolder);

            Long id = keyHolder.getKey() != null ? keyHolder.getKey().longValue() : null;
            return new User(id, user.username(), user.passwordHash(), user.roles(), user.enabled(), user.createdAt());
        } else {
            String sql = "UPDATE users SET username = ?, password_hash = ?, roles = ?, enabled = ? WHERE id = ?";
            jdbcTemplate.update(sql, user.username(), user.passwordHash(), user.roles(), user.enabled() ? 1 : 0, user.id());
            return user;
        }
    }

    public long count() {
        String sql = "SELECT COUNT(1) FROM users";
        Long count = jdbcTemplate.queryForObject(sql, Long.class);
        return count != null ? count : 0L;
    }
}
