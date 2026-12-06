"""Enrich bigdata_lab_content.json with web-researched step-by-step tutorials.

Reads the root JSON, adds `topics_overview` + per-experiment `tutorial_steps`,
`concepts` and `references`, then writes both the root copy and the
public/data copy served to the browser. Original fields are preserved.
"""
import copy
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "bigdata_lab_content.json"
DST = ROOT / "public" / "data" / "bigdata_lab_content.json"

TOPICS_OVERVIEW = [
    {
        "topic": "MongoDB",
        "experiments_count": 4,
        "description": (
            "Document-oriented NoSQL database. Data lives in databases, "
            "collections (like tables) hold JSON-like documents (like rows), "
            "and fields act like columns. The labs use mongosh with the "
            "HospitalDB/DoctorsColl and TeachersDB/TeachersColl datasets."
        ),
        "setup": [
            "Install MongoDB Community or run docker run -d -p 27017:27017 mongo:7",
            "Connect with mongosh (prompts for password so it stays out of shell history)",
            "Run show dbs, then use HospitalDB to select the lab database",
        ],
        "tutorial_steps": [
            {"step": 1, "title": "Connect with mongosh",
             "details": "Start mongosh against a throwaway server, never production. List databases with show dbs.",
             "command": "mongosh\nshow dbs"},
            {"step": 2, "title": "Select database and inspect collections",
             "details": "use HospitalDB switches context (it materialises on first write). show collections lists DoctorsColl.",
             "command": "use HospitalDB\nshow collections"},
            {"step": 3, "title": "Insert documents",
             "details": "insertOne takes a single document, insertMany an array. MongoDB adds _id automatically.",
             "command": 'db.DoctorsColl.insertMany([{did: 201, dname: "Asha", dept: "Cardio", salary: 95000, exp: 14}])'},
            {"step": 4, "title": "Query with find and operators",
             "details": "find(filter, projection). Use comparison operators $gt/$lt/$eq/$ne and logical $and/$or.",
             "command": "db.DoctorsColl.find({salary: {$gt: 80000}})\ndb.TeachersColl.find({$or: [{sal: {$gt: 30000}}, {exp: {$gt: 10}}]})"},
            {"step": 5, "title": "Shape results: projection, sort, limit, skip",
             "details": "Second find() argument is projection (1 include, 0 exclude; _id is the only mixable field). Chain sort/limit/skip for paging.",
             "command": 'db.DoctorsColl.find({}, {dname: 1, dept: 1, _id: 0}).sort({salary: -1}).skip(1).limit(2)'},
            {"step": 6, "title": "Update safely",
             "details": "updateOne/updateMany take (filter, update). $set replaces a field, $inc adds, $unset removes. Check matchedCount/modifiedCount.",
             "command": 'db.DoctorsColl.updateOne({did: 202}, {$set: {salary: 90000}})'},
            {"step": 7, "title": "Delete and drop",
             "details": "deleteOne removes the first match, deleteMany all matches (empty filter wipes the collection), drop() removes the collection itself.",
             "command": "db.DoctorsColl.deleteOne({did: 207})\ndb.DoctorsColl.deleteMany({salary: {$lt: 50000}})"},
            {"step": 8, "title": "Index and explain",
             "details": "createIndex speeds repeated filters; getIndexes lists them. explain('executionStats') shows whether the query used the index.",
             "command": 'db.DoctorsColl.createIndex({dept: 1, exp: 1})\ndb.DoctorsColl.find({dept: "Cardio"}).explain("executionStats")'},
        ],
        "references": [
            {"title": "MongoDB basics: connect with mongosh, CRUD, first index (HubDatAI)", "url": "https://hubdatai.com/posts/mongodb-basics-mongosh-crud-indexes-first-steps/"},
            {"title": "MongoDB CRUD Operations in mongosh (DbSchema)", "url": "https://DbSchema.com/blog/mongodb/mongodb-crud-operations/"},
            {"title": "CRUD: insert, find, update, delete (GroovyGrails)", "url": "https://groovygrails.in/tutorial/mongodb-tutorial/mongodb-crud"},
            {"title": "MongoDB Crash Course: shell + CRUD (NeetCode)", "url": "https://neetcode.io/courses/lessons/mongodb"},
        ],
    },
    {
        "topic": "Apache Hive",
        "experiments_count": 2,
        "description": (
            "Data-warehouse layer on Hadoop that queries huge HDFS datasets "
            "with HiveQL, an SQL-like language. Hive stores no data itself; "
            "it organises and describes files already in HDFS."
        ),
        "setup": [
            "Start Hadoop/HDFS, then open the Hive CLI (hive) or Beeline",
            "Prepare local text files such as order.txt and product_catalog.txt",
            "Confirm the working database with show databases",
        ],
        "tutorial_steps": [
            {"step": 1, "title": "Understand the Hive model",
             "details": "HDFS keeps flat distributed files; Hive maps tables onto directories so analysts can SELECT instead of writing MapReduce.",
             "command": "show databases;"},
            {"step": 2, "title": "Pick correct data types",
             "details": "Numeric INT/BIGINT/DOUBLE/DECIMAL, DATE/TIMESTAMP, STRING/VARCHAR/CHAR, BOOLEAN, plus ARRAY/MAP/STRUCT for nested data.",
             "command": "-- dimensions STRUCT<length:DOUBLE, width:DOUBLE>"},
            {"step": 3, "title": "Create a database and tables",
             "details": "CREATE DATABASE groups tables. ROW FORMAT DELIMITED FIELDS TERMINATED BY ',' matches the lab CSV-style text files.",
             "command": "CREATE DATABASE IF NOT EXISTS retail_db;\nUSE retail_db;\nCREATE TABLE IF NOT EXISTS orders (oid INT, cname STRING, pname STRING, price DOUBLE, qty INT) ROW FORMAT DELIMITED FIELDS TERMINATED BY ',';"},
            {"step": 4, "title": "Load local files into Hive",
             "details": "LOAD DATA LOCAL INPATH copies a local file into the table directory (omit LOCAL to move from inside HDFS). OVERWRITE replaces existing rows.",
             "command": "LOAD DATA LOCAL INPATH '/home/user/order.txt' INTO TABLE orders;"},
            {"step": 5, "title": "Query tables and nested fields",
             "details": "SELECT works like SQL. Index arrays tags[0], look up maps specs['brand'], and dereference structs dimensions.length.",
             "command": "SELECT * FROM orders LIMIT 10;\nSELECT tags[0], specifications['brand'], dimensions.length FROM product_catalog;"},
            {"step": 6, "title": "Partition large tables",
             "details": "PARTITIONED BY splits storage into HDFS subdirectories per value, so filters read one directory. Static sets values per INSERT; dynamic derives them from the SELECT.",
             "command": "CREATE TABLE orders_part (oid INT, amount DOUBLE) PARTITIONED BY (region STRING);\nSET hive.exec.dynamic.partition.mode=nonstrict;\nSHOW PARTITIONS orders_part;"},
            {"step": 7, "title": "Filter with operators",
             "details": "Arithmetic (+ - * / % DIV), relational (= != < > <= >=) and logical (AND OR NOT) operators mirror SQL in WHERE clauses.",
             "command": "SELECT oid, qty*price AS total FROM orders WHERE qty >= 5 AND price > 1000;"},
            {"step": 8, "title": "Summarise with built-in functions",
             "details": "Mathematical ROUND/CEIL/FLOOR/ABS, aggregates SUM/COUNT/AVG/MIN/MAX, and string UPPER/LOWER/CONCAT/LENGTH.",
             "command": "SELECT COUNT(*), SUM(qty*price), AVG(price) FROM orders;\nSELECT UPPER(pname), ROUND(price) FROM orders;"},
        ],
        "references": [
            {"title": "Managing Data in Hive: databases, tables, LOAD DATA, partitions", "url": "https://kindatechnical.com/apache-hadoop/lesson-29-managing-data-in-hive.html"},
            {"title": "How to create a Hive table and load data from a CSV file (LabEx)", "url": "https://labex.io/tutorials/hadoop-how-to-create-a-hive-table-and-load-data-from-a-csv-file-415637"},
            {"title": "Partitioned Table Example (Spark Code Hub)", "url": "https://www.sparkcodehub.com/hive/partitions/partitioned-table-example"},
        ],
    },
    {
        "topic": "Tableau",
        "experiments_count": 5,
        "description": (
            "Visual analytics platform. Connect to data such as Sample "
            "Superstore, build worksheets with drag-and-drop shelves, then "
            "combine them into reports and dashboards."
        ),
        "setup": [
            "Install Tableau Desktop or sign up for Tableau Public",
            "Download the Sample - Superstore dataset to follow every lab",
            "Start a new workbook: File > New, then connect to the CSV",
        ],
        "tutorial_steps": [
            {"step": 1, "title": "Connect and inspect the data source",
             "details": "Add Sample Superstore as the source. Check data types: dates as Date, State/City as geographic dimensions.",
             "command": "File > New > Text file > Sample - Superstore.csv"},
            {"step": 2, "title": "Assign geographic roles",
             "details": "Click a field's data-type icon > Geographic Role > State/Province. Tableau then generates Latitude/Longitude measures (globe icons).",
             "command": "State > Geographic Role > State/Province"},
            {"step": 3, "title": "Build a filled map",
             "details": "Double-click State: Tableau drops generated Latitude/Longitude on Rows/Columns. Drag Sales to Color for a filled (choropleth) map.",
             "command": "Double-click [State]; drag [Sales] to Color"},
            {"step": 4, "title": "Create calculated fields",
             "details": "Right-click a measure > Create > Calculated Field. Profit Ratio is SUM([Profit]) / SUM([Sales]); Tableau validates the formula live.",
             "command": "SUM([Profit]) / SUM([Sales])  // Profit Ratio"},
            {"step": 5, "title": "Classify with logic and dates",
             "details": "IF/ELSE labels (high/low sales, profitable/loss) and DATEDIFF('day', [Order Date], [Ship Date]) power Q4-Q6 style analysis.",
             "command": 'IF [Sales] >= 100000 THEN "High Sales" ELSE "Low Sales" END'},
            {"step": 6, "title": "Filter, sort and find Top N",
             "details": "Drag fields to Filters for segments/years; use the Top tab or INDEX()/RANK() table calculations for Top-10-by-region reports.",
             "command": "Filter: [Order Date] YEAR = 2015; Top 10 by SUM([Sales])"},
            {"step": 7, "title": "Assemble reports and dashboards",
             "details": "New Dashboard > drag worksheets in. KPI cards use big SUM numbers; maps, bars and trend lines share highlight/filter actions.",
             "command": "Dashboard > drag Sheet1..SheetN > Fit > Entire View"},
            {"step": 8, "title": "Format, label and share",
             "details": "Show mark labels, fix the color legend, add titles, then export as packaged workbook or publish to Tableau Public/Server.",
             "command": "Worksheet > Show Mark Labels; Server > Publish Workbook"},
        ],
        "references": [
            {"title": "Tableau Maps: Complete Tutorial of Mapping (Guru99)", "url": "https://www.guru99.com/tableau-maps.html"},
            {"title": "Tableau Map - How to Create, Step by Step (ExcelMojo)", "url": "https://www.excelmojo.com/tableau-map/"},
            {"title": "Step 4: Explore your data geographically (Tableau Help)", "url": "https://help.tableau.com/current/guides/get-started-tutorial/en-us/get-started-tutorial-explore.htm"},
            {"title": "How to Make a Map in Tableau (Graphed)", "url": "https://www.graphed.com/blog/how-to-make-a-map-in-tableau"},
        ],
    },
    {
        "topic": "HDFS",
        "experiments_count": 2,
        "description": (
            "Hadoop Distributed File System: the storage layer under Hive and "
            "MapReduce. One shell pattern (hdfs dfs -<command>) manages "
            "directories, uploads, downloads, and file metadata."
        ),
        "setup": [
            "Have a running Hadoop single-node or cluster (hdfs dfs -ls / must respond)",
            "Keep a local scratch dir with small .txt files for put/get practice",
            "Note hadoop fs and hdfs dfs are aliases for the same file commands",
        ],
        "tutorial_steps": [
            {"step": 1, "title": "List and make directories",
             "details": "-ls lists, -mkdir creates (-p makes parents). Paths are absolute in HDFS, e.g. /user/you/lab.",
             "command": "hdfs dfs -ls /\nhdfs dfs -mkdir -p /user/you/lab"},
            {"step": 2, "title": "Create and grow files in place",
             "details": "-touchz creates a zero-byte file; -appendToFile concatenates local file(s) onto an HDFS file.",
             "command": "hdfs dfs -touchz /user/you/lab/notes.txt\nhdfs dfs -appendToFile local.txt /user/you/lab/notes.txt"},
            {"step": 3, "title": "Read file content",
             "details": "-cat prints whole files (pipe to head for a peek); -head/-tail show the first/last kilobyte.",
             "command": "hdfs dfs -cat /user/you/lab/notes.txt | head -5\nhdfs dfs -tail /user/you/lab/notes.txt"},
            {"step": 4, "title": "Upload from local disk",
             "details": "-put and -copyFromLocal copy local files into HDFS (local copy stays). -moveFromLocal deletes the local copy after copying.",
             "command": "hdfs dfs -put f21.txt /user/you/lab/\nhdfs dfs -moveFromLocal f22.txt /user/you/lab/"},
            {"step": 5, "title": "Download back to local",
             "details": "-get and -copyToLocal copy HDFS files to the local filesystem for inspection.",
             "command": "hdfs dfs -get /user/you/lab/notes.txt ./notes_copy.txt"},
            {"step": 6, "title": "Copy and move inside HDFS",
             "details": "-cp duplicates and -mv renames/moves paths without touching local disk.",
             "command": "hdfs dfs -cp /user/you/lab/notes.txt /user/you/lab/notes.bak\nhdfs dfs -mv /user/you/lab/notes.bak /user/you/lab/archive/"},
            {"step": 7, "title": "Delete files and directories",
             "details": "-rm deletes files; add -r (-rm -r) to remove directories recursively. There is no trash by default.",
             "command": "hdfs dfs -rm /user/you/lab/notes.bak\nhdfs dfs -rm -r /user/you/lab/archive"},
            {"step": 8, "title": "Inspect size and metadata",
             "details": "-du shows each entry's size, -du -s the total, and -stat prints block size, replication and timestamps.",
             "command": "hdfs dfs -du /user/you/lab\nhdfs dfs -du -s /user/you/lab\nhdfs dfs -stat /user/you/lab/notes.txt"},
        ],
        "references": [
            {"title": "Essential HDFS Commands for Data Engineers (AllThingData)", "url": "https://allthingdata.substack.com/p/essential-hdfs-commands-for-data"},
            {"title": "Hadoop Commands to Manage Files on HDFS (TecAdmin)", "url": "https://tecadmin.net/hadoop-commands-to-manage-files-on-hdfs/"},
            {"title": "Common HDFS commands (Alibaba Cloud docs)", "url": "https://help.aliyun.cn/en/emr/emr-on-ecs/user-guide/hdfs-common-commands"},
        ],
    },
]

# Per-experiment hands-on steps, keyed by experiment id. Each keeps the lab's
# original aim and adds runnable web-researched guidance.
EXPERIMENT_TUTORIALS = {
    1: {
        "concepts": ["KPI cards", "Time-series line chart", "Filled map", "Bar chart", "Dashboard layout"],
        "tutorial_steps": [
            {"step": 1, "title": "Connect Superstore and plan the dashboard", "details": "New workbook on Sample Superstore. Plan 5 tiles: Total Sales, Total Profit, Profit Ratio, Monthly Sales Trend, Geographical Performance, Sales by Category.", "command": None},
            {"step": 2, "title": "Build KPI tiles", "details": "One sheet per KPI: drag Sales/Profit to Text, format as currency, rename KPI Total Sales / KPI Total Profit.", "command": "SUM([Sales]) -> 1,924,338; SUM([Profit]) -> 224,078"},
            {"step": 3, "title": "Add Monthly Sales Trend", "details": "Order Date (Month) to Columns, Sales to Rows as a line. Drag Profit to Color or a second axis for the profit overlay.", "command": None},
            {"step": 4, "title": "Add map and category bars", "details": "Double-click State for the filled map colored by Sales. Bars: Category/Sub-Category on Columns, Sales/Profit on Rows.", "command": None},
            {"step": 5, "title": "Assemble and publish", "details": "New Dashboard, drag all sheets in, set Fit > Entire View, add filter actions, then publish the workbook.", "command": None},
        ],
    },
    2: {
        "concepts": ["$or/$and queries", "explain plans", "Compound indexes", "Aggregation pipeline"],
        "tutorial_steps": [
            {"step": 1, "title": "Open HospitalDB in mongosh", "details": "Connect and switch to HospitalDB; confirm DoctorsColl exists before running Q65-Q70.", "command": "use HospitalDB\nshow collections"},
            {"step": 2, "title": "Run advanced find queries (Q65-Q68)", "details": "Filter on dept plus experience with $gt; combine clauses with $and/$or.", "command": "db.DoctorsColl.find({dept: 'Cardio', exp: {$gt: 10}})"},
            {"step": 3, "title": "Read the query plan (Q69)", "details": "Append .explain('executionStats'): COLLSCAN with high docsExamined means no usable index.", "command": "db.DoctorsColl.find({dept: 'Cardio'}).explain('executionStats')"},
            {"step": 4, "title": "Add a compound index (Q70)", "details": "Index the filtered fields together, then re-run explain to see IXSCAN and lower examined counts.", "command": "db.DoctorsColl.createIndex({dept: 1, exp: 1})"},
            {"step": 5, "title": "Aggregate eCommerceDB orders (Q1-Q5)", "details": "Switch DB and group with $match/$group/$sort to total items sold per product.", "command": "use eCommerceDB\ndb.orders.aggregate([{$group: {_id: '$sku', totalItemsSold: {$sum: '$qty'}}}, {$sort: {totalItemsSold: -1}}])"},
        ],
    },
    3: {
        "concepts": ["Static partitioning", "Dynamic partitioning", "Hive operators", "Built-in functions"],
        "tutorial_steps": [
            {"step": 1, "title": "Create a partitioned table", "details": "PARTITIONED BY turns each region value into its own HDFS subdirectory.", "command": "CREATE TABLE orders_part (oid INT, amount DOUBLE) PARTITIONED BY (region STRING);"},
            {"step": 2, "title": "Load the West/East/North/South partitions", "details": "Static INSERT names each partition value explicitly; verify with SHOW PARTITIONS.", "command": "INSERT INTO orders_part PARTITION (region='West') SELECT oid, amount FROM orders WHERE region='West';\nSHOW PARTITIONS orders_part;"},
            {"step": 3, "title": "Try dynamic partitioning", "details": "Let Hive derive partition values from the SELECT; enable nonstrict mode first.", "command": "SET hive.exec.dynamic.partition=true;\nSET hive.exec.dynamic.partition.mode=nonstrict;"},
            {"step": 4, "title": "Filter with operators", "details": "Arithmetic computes totals; relational + logical operators filter rows, exactly like SQL.", "command": "SELECT oid, qty*price AS total FROM orders WHERE qty >= 5 AND (price > 1000 OR category='electronics');"},
            {"step": 5, "title": "Summarise with functions", "details": "ROUND/GST math per row, then SUM/COUNT/AVG over the table; UPPER/CONCAT for text.", "command": "SELECT SUM(qty*price), COUNT(*), AVG(price), MIN(price), MAX(price) FROM orders;"},
        ],
    },
    4: {
        "concepts": ["use/create database", "insert + find", "Projection", "Comparison operators", "Logical operators", "countDocuments"],
        "tutorial_steps": [
            {"step": 1, "title": "Create HospitalDB and DoctorsColl", "details": "use switches/creates the DB on first write; insertOne or createCollection creates the collection.", "command": "use HospitalDB\ndb.createCollection('DoctorsColl')"},
            {"step": 2, "title": "Insert and read doctors (Q4-Q7)", "details": "Seed did/dname/dept/salary/exp/qual docs, then find() all and by did.", "command": "db.DoctorsColl.find()\ndb.DoctorsColl.find({did: 205})"},
            {"step": 3, "title": "Filter with comparison operators (Q11-Q17)", "details": "$gt/$lt/$gte/$lte/$eq/$ne on salary/exp; chain countDocuments for quick totals.", "command": "db.DoctorsColl.find({salary: {$gt: 80000}})\ndb.DoctorsColl.countDocuments({exp: {$gte: 10}})"},
            {"step": 4, "title": "Combine with $and/$or (Q18-Q19)", "details": "$or matches any clause, $and (or comma-separated fields) matches all.", "command": "db.DoctorsColl.find({$or: [{salary: {$gt: 85000}}, {exp: {$gt: 15}}]})"},
            {"step": 5, "title": "Project only needed fields (Q20-Q22)", "details": "Second argument selects fields: 1 keeps, 0 drops; _id is the only field you can mix.", "command": "db.DoctorsColl.find({dept: 'Cardio'}, {dname: 1, salary: 1, _id: 0})"},
        ],
    },
    5: {
        "concepts": ["$exists / schema-free", "Projection", "sort/limit/skip", "updateOne/updateMany", "$set/$inc/$unset", "deleteOne/deleteMany", "Indexes"],
        "tutorial_steps": [
            {"step": 1, "title": "Project fields (Q29-Q33)", "details": "Include dname/dept with 1, drop _id with 0. Mixing include/exclude otherwise errors (Location31254).", "command": "db.DoctorsColl.find({}, {dname: 1, dept: 1, _id: 0})"},
            {"step": 2, "title": "Sort and page (Q34-Q39)", "details": "sort({salary: -1}) for descending; skip/limit page through results; countDocuments totals them.", "command": "db.DoctorsColl.find().sort({salary: -1}).skip(3).limit(3)"},
            {"step": 3, "title": "Update salaries (Q40-Q47)", "details": "$set overwrites, $inc adds (use for raises), $unset deletes a field; upsert:true inserts when nothing matches.", "command": "db.DoctorsColl.updateOne({did: 204}, {$set: {salary: 90000}})\ndb.DoctorsColl.updateMany({dept: 'Cardio'}, {$inc: {salary: 5000}})"},
            {"step": 4, "title": "Delete precisely (Q48-Q53)", "details": "deleteOne vs deleteMany by filter ($lt salary, $exists qual). Schema-free $exists finds docs missing a field.", "command": "db.DoctorsColl.deleteMany({salary: {$lt: 50000}})\ndb.DoctorsColl.find({qual: {$exists: false}})"},
            {"step": 5, "title": "Index and verify (Q54-Q62)", "details": "explain before/after createIndex to prove IXSCAN; getIndexes audits, dropIndex/dropIndexes clean up.", "command": "db.DoctorsColl.createIndex({did: 1})\ndb.DoctorsColl.getIndexes()"},
        ],
    },
    6: {
        "concepts": ["Hive architecture", "Primitive types", "ARRAY/MAP/STRUCT", "LOAD DATA", "SELECT"],
        "tutorial_steps": [
            {"step": 1, "title": "See why Hive exists", "details": "HDFS + MapReduce are powerful but verbose; Hive maps SQL-like queries onto distributed files.", "command": "hive   -- open the Hive CLI"},
            {"step": 2, "title": "Prepare order.txt and product_catalog.txt", "details": "Local comma-delimited files; the catalog row includes tags array, specifications map, dimensions struct.", "command": "cat order.txt | head -3"},
            {"step": 3, "title": "Create retail_db and tables", "details": "CREATE DATABASE, then tables with matching primitive + complex columns and ',' delimiters.", "command": "CREATE DATABASE IF NOT EXISTS retail_db;\nUSE retail_db;"},
            {"step": 4, "title": "Load local files", "details": "LOAD DATA LOCAL INPATH copies each txt file into its table directory.", "command": "LOAD DATA LOCAL INPATH '/home/user/order.txt' INTO TABLE orders;"},
            {"step": 5, "title": "Query flat and nested columns", "details": "SELECT * checks the load; tags[0], specs['brand'], dimensions.length read nested fields.", "command": "SELECT * FROM orders LIMIT 10;"},
        ],
    },
    7: {
        "concepts": ["Filled map", "Calculated field: Profit Ratio", "Unprofitable-state analysis", "Segment/year filters"],
        "tutorial_steps": [
            {"step": 1, "title": "Map state-wise sales (Q1)", "details": "Double-click State for the auto map, drag Sales to Color for the filled view.", "command": "Double-click [State]; [Sales] -> Color"},
            {"step": 2, "title": "Show Grip Envelope profit ratio (Q2)", "details": "Calculated field SUM([Profit])/SUM([Sales]); filter Product to Grip Envelope.", "command": "SUM([Profit]) / SUM([Sales])"},
            {"step": 3, "title": "Spot the surrounded unprofitable state (Q3)", "details": "Filter Category to Technology, color states by Profit (red/blue diverging) and read the map.", "command": "[Category] = Technology; [Profit] -> Color"},
            {"step": 4, "title": "Worst envelope ratio, Corporate 2015 (Q4)", "details": "Filters: Segment Corporate, Year 2015, envelopes; sort Profit Ratio ascending.", "command": None},
        ],
    },
    8: {
        "concepts": ["Top-customer analysis", "State sales ranking", "Calculated fields", "IF classification", "DATEDIFF", "Filters"],
        "tutorial_steps": [
            {"step": 1, "title": "Top customer + profit ratio (Q1)", "details": "Sort customers by SUM(Profit) desc; Profit Ratio = SUM(Profit)/SUM(Sales).", "command": "SUM([Profit]) / SUM([Sales])"},
            {"step": 2, "title": "Highest-sales state (Q2)", "details": "State rows, SUM(Sales) sorted descending; read the top row total.", "command": None},
            {"step": 3, "title": "Order quantity vs discount (Q3)", "details": "Customer rows with SUM(Quantity) and AVG(Discount); sort by quantity.", "command": None},
            {"step": 4, "title": "Classify performance and profit (Q4-Q5)", "details": "Sales Performance: IF [Sales] >= 100000 THEN 'High Sales' ELSE 'Low Sales'. Profit Status: profitable/loss/break-even per category with distinct colors.", "command": 'IF [Sales] >= 100000 THEN "High Sales" ELSE "Low Sales" END'},
            {"step": 5, "title": "Elapsed ship days + Tech profit view (Q6-Q7)", "details": "DATEDIFF('day', [Order Date], [Ship Date]); filter Category to Technology and show profit by product.", "command": "DATEDIFF('day', [Order Date], [Ship Date])"},
        ],
    },
    9: {
        "concepts": ["hdfs dfs pattern", "mkdir"],
        "tutorial_steps": [
            {"step": 1, "title": "Check the HDFS shell responds", "details": "List the root to prove the NameNode is reachable.", "command": "hdfs dfs -ls /"},
            {"step": 2, "title": "Make your lab directory", "details": "-mkdir -p creates parents as needed; re-list to confirm.", "command": "hdfs dfs -mkdir -p /user/you/lab01\nhdfs dfs -ls /user/you"},
        ],
    },
    10: {
        "concepts": ["$or/$and", "updateOne + $set", "deleteOne/deleteMany", "drop", "explain", "Indexes"],
        "tutorial_steps": [
            {"step": 1, "title": "Logical filters on TeachersColl", "details": "$or widens, $and narrows sal/exp filters on Teachers DB.", "command": "db.TeachersColl.find({$or: [{sal: {$gt: 30000}}, {exp: {$gt: 10}}]})\ndb.TeachersColl.find({$and: [{sal: {$gt: 30000}}, {exp: {$gt: 10}}]})"},
            {"step": 2, "title": "Update one salary", "details": "$set changes only the named field; verify with a follow-up find.", "command": "db.TeachersColl.updateOne({tid: 102}, {$set: {sal: 80000}})"},
            {"step": 3, "title": "Delete in stages", "details": "deleteOne, then filtered deleteMany ($exists), then empty-filter wipe, then drop() for the collection itself.", "command": "db.TeachersColl.deleteOne({tid: 105})\ndb.TeachersColl.deleteMany({sal: {$exists: false}})\ndb.TeachersColl.drop()"},
            {"step": 4, "title": "Explain and index", "details": "explain('executionStats') before/after a descending sal index proves the speedup.", "command": "db.TeachersColl.find({tid: 104}).explain('executionStats')\ndb.TeachersColl.createIndex({sal: -1})\ndb.TeachersColl.getIndexes()"},
        ],
    },
    11: {
        "concepts": ["Dashboard planning", "KPI tiles", "Sheet layout"],
        "tutorial_steps": [
            {"step": 1, "title": "Plan the dashboard grid", "details": "Same Superstore base as assignment 13: KPIs on top, trend + map + bars below.", "command": None},
            {"step": 2, "title": "Build one sheet per tile", "details": "KPI sheets first (SUM text), then trend line, map and category bars.", "command": None},
            {"step": 3, "title": "Compose and fit", "details": "Dashboard > drag sheets in > Fit Entire View > add title and filters.", "command": None},
        ],
    },
    12: {
        "concepts": ["Crosstab reports", "Region x product matrix", "Percent of total", "Top-N ranking"],
        "tutorial_steps": [
            {"step": 1, "title": "Category-wise sales (Q1)", "details": "Category rows x SUM(Sales) text table; sort descending.", "command": None},
            {"step": 2, "title": "Region x product matrix (Q2)", "details": "Region columns, Sub-Category rows, SUM(Sales) text - the crosstab in the lab screenshots.", "command": None},
            {"step": 3, "title": "State-wise report (Q3)", "details": "State rows x SUM(Sales); optional map side-by-side for the same numbers.", "command": None},
            {"step": 4, "title": "Percent of total, Home Office Jun-2015 (Q4)", "details": "Quick Table Calculation > Percent of Total on SUM(Sales); filter Segment + Month.", "command": None},
            {"step": 5, "title": "Top 10 per region + rank no.2 (Q5)", "details": "Top filter N=10 by Sales per Region for 2015; compare Central vs West rank 2.", "command": None},
        ],
    },
    13: {
        "concepts": ["mkdir", "touchz", "appendToFile", "cat/head/tail", "put/get", "moveFromLocal", "cp/mv", "rm", "du/stat"],
        "tutorial_steps": [
            {"step": 1, "title": "Directories and empty files (1-2)", "details": "-mkdir then -touchz; -ls after each to confirm.", "command": "hdfs dfs -mkdir -p /user/you/lab06\nhdfs dfs -touchz /user/you/lab06/empty.txt"},
            {"step": 2, "title": "Append and read (3-5)", "details": "-appendToFile grows the file; -cat/-head/-tail read it back.", "command": "hdfs dfs -appendToFile local.txt /user/you/lab06/empty.txt\nhdfs dfs -cat /user/you/lab06/empty.txt"},
            {"step": 3, "title": "Move data both ways (6-8)", "details": "-put uploads, -get downloads, -moveFromLocal uploads and deletes local.", "command": "hdfs dfs -put f21.txt /user/you/lab06/\nhdfs dfs -get /user/you/lab06/f21.txt ./f21_copy.txt\nhdfs dfs -moveFromLocal f22.txt /user/you/lab06/"},
            {"step": 4, "title": "Copy, move, delete (9-12)", "details": "-cp/-mv stay inside HDFS; -rm files, -rm -r directories.", "command": "hdfs dfs -cp /user/you/lab06/f21.txt /user/you/lab06/f21.bak\nhdfs dfs -mv /user/you/lab06/f21.bak /user/you/lab06/archive/\nhdfs dfs -rm -r /user/you/lab06/archive"},
            {"step": 5, "title": "Sizes and metadata (13-15)", "details": "-du per entry, -du -s total, -stat for blocks/replication/times.", "command": "hdfs dfs -du /user/you/lab06\nhdfs dfs -du -s /user/you/lab06\nhdfs dfs -stat /user/you/lab06/f21.txt"},
        ],
    },
}


def main():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    data["topics_overview"] = copy.deepcopy(TOPICS_OVERVIEW)
    topic_refs = {t["topic"]: t["references"] for t in TOPICS_OVERVIEW}
    for exp in data["experiments"]:
        tut = EXPERIMENT_TUTORIALS.get(exp["id"], {})
        exp["concepts"] = tut.get("concepts", [])
        exp["tutorial_steps"] = tut.get("tutorial_steps", [])
        exp["references"] = topic_refs.get(exp["topic"], [])
    data["notes"] = list(data.get("notes", []))
    enrichment_note = (
        "Web-researched fields added: topics_overview[] plus per-experiment "
        "tutorial_steps[], concepts[] and references[] (see scripts/enrich_lab_data.py)."
    )
    if enrichment_note not in data["notes"]:
        data["notes"].append(enrichment_note)
    out = json.dumps(data, ensure_ascii=False, indent=2)
    SRC.write_text(out, encoding="utf-8")
    DST.parent.mkdir(parents=True, exist_ok=True)
    DST.write_text(out, encoding="utf-8")
    steps = sum(len(e.get("tutorial_steps", [])) for e in data["experiments"])
    print(f"experiments={len(data['experiments'])} topics={len(data['topics_overview'])} experiment_steps={steps}")
    print(f"wrote {SRC} and {DST}")


if __name__ == "__main__":
    main()
