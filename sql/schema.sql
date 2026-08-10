-- HDB Resale + Building Stock (Relational schema)

DROP DATABASE IF EXISTS hdb_db;
CREATE DATABASE hdb_db CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE hdb_db;

SET sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION';

-- tables
CREATE TABLE town (
  town_code VARCHAR(20) PRIMARY KEY,
  town_name VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE flat_type (
  flat_type VARCHAR(20) PRIMARY KEY
) ENGINE=InnoDB;

CREATE TABLE flat_model (
  flat_model VARCHAR(60) PRIMARY KEY
) ENGINE=InnoDB;

CREATE TABLE room_type (
  room_type VARCHAR(30) PRIMARY KEY
) ENGINE=InnoDB;

-- Core entities
CREATE TABLE building (
  building_id INT AUTO_INCREMENT PRIMARY KEY,
  town_code VARCHAR(20) NOT NULL,
  blk_no VARCHAR(10) NOT NULL,
  street VARCHAR(120) NOT NULL,
  max_floor_lvl INT NULL,
  year_completed SMALLINT NULL,
  residential TINYINT(1) NULL,
  commercial TINYINT(1) NULL,
  market_hawker TINYINT(1) NULL,
  miscellaneous TINYINT(1) NULL,
  multistorey_carpark TINYINT(1) NULL,
  precinct_pavilion TINYINT(1) NULL,
  total_dwelling_units INT NULL,
  CONSTRAINT fk_building_town FOREIGN KEY (town_code) REFERENCES town(town_code),
  CONSTRAINT uq_building_addr UNIQUE (town_code, blk_no, street)
) ENGINE=InnoDB;

-- Associative entity for building stock by room type (resolves M:N)
CREATE TABLE building_room_stock (
  building_id INT NOT NULL,
  room_type VARCHAR(30) NOT NULL,
  sold_units INT NULL,
  rental_units INT NULL,
  PRIMARY KEY (building_id, room_type),
  CONSTRAINT fk_stock_building FOREIGN KEY (building_id) REFERENCES building(building_id) ON DELETE CASCADE,
  CONSTRAINT fk_stock_roomtype FOREIGN KEY (room_type) REFERENCES room_type(room_type)
) ENGINE=InnoDB;

CREATE TABLE resale_transaction (
  transaction_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  building_id INT NOT NULL,
  flat_type VARCHAR(20) NOT NULL,
  flat_model VARCHAR(60) NOT NULL,
  month CHAR(7) NOT NULL,            -- YYYY-MM
  storey_range VARCHAR(20) NULL,
  floor_area_sqm DECIMAL(6,2) NULL,
  lease_commence_date SMALLINT NULL, -- year
  remaining_lease VARCHAR(50) NULL,
  resale_price INT NOT NULL,
  CONSTRAINT fk_tx_building FOREIGN KEY (building_id) REFERENCES building(building_id),
  CONSTRAINT fk_tx_flattype FOREIGN KEY (flat_type) REFERENCES flat_type(flat_type),
  CONSTRAINT fk_tx_flatmodel FOREIGN KEY (flat_model) REFERENCES flat_model(flat_model),
  INDEX idx_tx_month (month),
  INDEX idx_tx_flat_type (flat_type),
  INDEX idx_tx_flat_model (flat_model),
  INDEX idx_tx_building (building_id)
) ENGINE=InnoDB;
