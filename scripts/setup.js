const fs=require('fs'),{Client}=require('pg');
(async()=>{const c=new Client({connectionString:process.env.DATABASE_URL});await c.connect();
await c.query(fs.readFileSync(__dirname+'/schema.sql','utf8'));await c.end();console.log('Database ready')})().catch(e=>{console.error(e);process.exit(1)});
