# HDB Resale App

This project was completed for database design and web implementation. The task required using a real open dataset, critiquing it, modelling the structure with a E/R diagram, mapping that model to relational tables in at least 3NF, implementing the schema in MySQL, and building a simple Node.js web application to query the database.

I used two datasets related to Singapore Housing and Development Board (HDB):
- Resale flat prices from January 2017 onwards  
- HDB property information including building characteristics and unit stock

The original dataset contained repeating columns for sold and rental units by room type, which were normalised into an associative entity so the structure could be implemented correctly in the relational model.

## Objectives Achieved

The project fulfilled the following academic goals:

1. Dataset critique using quality criteria such as level of detail, documentation, interrelation and discoverability.  
2. Construction of a complete E/R diagram using:
   - Rectangles for entities  
   - Diamonds for relationships  
   - Ellipses for attributes  
   - Underlined ellipses for primary keys  
3. Mapping to relational schema with explicit primary and foreign keys.  
4. Import of instance data from CSV files so all tables and fields are used multiple times.  
5. Development of a working Node web application using Express and mysql2 to demonstrate:
   - Filters  
   - Aggregate queries  
   - Join queries answering research questions.

## Relational Database Structure

Tables implemented:

- TOWN(town_code PK, town_name)  
- BUILDING(building_id PK, blk_no, street, max_floor_lvl, year_completed, residential, commercial, market_hawker, multistorey_carpark, precinct_pavilion, total_dwelling_units, town_code FK)  
- FLAT_TYPE(flat_type PK)  
- FLAT_MODEL(flat_model PK)  
- ROOM_TYPE(room_type PK)  
- BUILDING_ROOM_STOCK(building_id PK/FK, room_type PK/FK, sold_units, rental_units)  
- RESALE_TRANSACTION(transaction_id PK, month, storey_range, floor_area_sqm, lease_commence_date, remaining_lease, resale_price, building_id FK, flat_type FK, flat_model FK)

## Web Application Features

The application provides several basic pages:

- Towns summary with number of buildings and transactions  
- Building search and building detail view  
- Transactions browser with dropdown filters  
- Example report queries shown on a dedicated page.

## How to Run

### Requirements

- macOS on Apple Silicon (M2 MacBook)  
- Visual Studio Code  
- Node.js LTS  
- MySQL Server  
- npm packages (express, ejs, mysql2, dotenv)

### Installation

Open the project folder in VS Code terminal and run:

npm install

Copy the environment example:

cp .env.example .env

Create the database and import data:

npm run db:setup

Start the web server:

npm start

Then open in a browser:

http://localhost:3000

## Reflection from my Perspective

Working with this dataset showed why a database approach was necessary instead of just sorting a spreadsheet. Questions involving price averages by town, most expensive transactions and building stock required multiple joins and GROUP BY aggregation. Transforming the many-to-many stock columns into BUILDING_ROOM_STOCK improved the normalisation and made the relational mapping clearer. Overall the implementation reflected the E/R model well, though importing very large CSV files took noticeable time on my laptop.

