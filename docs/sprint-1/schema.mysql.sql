-- LiveTune • Sprint 1 • MySQL 8.0.19+ • Chỉ chạy trên schema trống.
-- Đây là thiết kế đích, không phải lệnh migration cho database đang dùng.
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  passwordHash VARCHAR(255) NOT NULL,
  displayName VARCHAR(80) NOT NULL,
  createdAt BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE channels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  createdAt BIGINT NOT NULL,
  FOREIGN KEY (userId) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE songs (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  genre VARCHAR(50) NOT NULL,
  duration DOUBLE NOT NULL CHECK (duration > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  channelId INT NOT NULL,
  source VARCHAR(16) NOT NULL,
  eventId VARCHAR(64) NOT NULL,
  viewer VARCHAR(80) NOT NULL,
  songId VARCHAR(64) NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'waiting',
  createdAt BIGINT NOT NULL,
  endedAt BIGINT NULL,
  UNIQUE KEY uq_event (channelId, source, eventId),
  UNIQUE KEY uq_channel_request (channelId, id),
  KEY ix_queue (channelId, status, id),
  KEY ix_history (channelId, endedAt, id),
  FOREIGN KEY (channelId) REFERENCES channels(id),
  FOREIGN KEY (songId) REFERENCES songs(id),
  CHECK ((status = 'waiting' AND endedAt IS NULL)
      OR (status IN ('played','skipped') AND endedAt IS NOT NULL AND endedAt >= createdAt))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE player_state (
  channelId INT PRIMARY KEY,
  currentRequestId INT NULL,
  playing BOOLEAN NOT NULL DEFAULT FALSE,
  positionMs BIGINT NOT NULL DEFAULT 0 CHECK (positionMs >= 0),
  updatedAt BIGINT NOT NULL,
  version BIGINT NOT NULL DEFAULT 0,
  FOREIGN KEY (channelId) REFERENCES channels(id),
  FOREIGN KEY (channelId, currentRequestId) REFERENCES requests(channelId, id),
  CHECK (playing IN (0,1)),
  CHECK (currentRequestId IS NOT NULL OR (playing = FALSE AND positionMs = 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
