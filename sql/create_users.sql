
CREATE USER IF NOT EXISTS 'hdb_app'@'localhost' IDENTIFIED BY 'MyRealApp123';
GRANT SELECT ON hdb_db.* TO 'hdb_app'@'localhost';

CREATE USER IF NOT EXISTS 'hdb_loader'@'localhost' IDENTIFIED BY 'MyLoader123';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER ON hdb_db.* TO 'hdb_loader'@'localhost';

-- GRANT CREATE, DROP ON *.* TO 'hdb_loader'@'localhost';

FLUSH PRIVILEGES;
