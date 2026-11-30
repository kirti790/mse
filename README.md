# Pennywise EC2 + RDS setup

Pennywise uses Node.js/Express on EC2 and Amazon RDS MySQL for expense and budget storage.

## EC2 setup

1. Create an RDS MySQL instance.
2. Run `schema.sql` against the RDS instance.
3. Create an application MySQL user and restrict it to the `pennywise` database.
4. Add EC2 as an allowed source in the RDS security group for TCP port `3306`.
5. Copy `.env.example` to `.env` and set the RDS endpoint and credentials.
6. Run:

```powershell
npm install
npm start
```

The app will be available on port `3000`. Put an Nginx reverse proxy in front if port `80` or HTTPS is needed.
