CREATE DATABASE IF NOT EXISTS krikbuzz;
USE krikbuzz;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('fan','admin') NOT NULL DEFAULT 'fan'
);

CREATE TABLE matches (
  id VARCHAR(50) PRIMARY KEY,
  team_a VARCHAR(50) NOT NULL,
  team_b VARCHAR(50) NOT NULL
);

CREATE TABLE balls (
  match_id VARCHAR(50) NOT NULL,
  seq INT NOT NULL,
  innings INT NOT NULL,
  over_no INT NOT NULL,
  ball_no INT NOT NULL,
  batter VARCHAR(50) NOT NULL,
  bowler VARCHAR(50) NOT NULL,
  runs INT NOT NULL DEFAULT 0,        -- runs off the bat
  extras INT NOT NULL DEFAULT 0,
  extra_type ENUM('wide','noball','bye','legbye'),
  is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
  commentary VARCHAR(300),
  PRIMARY KEY (match_id, seq),
  FOREIGN KEY (match_id) REFERENCES matches(id)
);

CREATE TABLE predictions (
  user_id INT NOT NULL,
  match_id VARCHAR(50) NOT NULL,
  innings INT NOT NULL,
  over_no INT NOT NULL,
  bucket ENUM('0-5','6-10','11+') NOT NULL,
  points INT,                          -- filled after the over
  PRIMARY KEY (user_id, match_id, innings, over_no),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (match_id) REFERENCES matches(id)
);

CREATE TABLE chat_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  match_id VARCHAR(50) NOT NULL,
  user_id INT NOT NULL,
  text VARCHAR(500) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (match_id) REFERENCES matches(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

INSERT INTO matches VALUES ('demo', 'India', 'Australia');