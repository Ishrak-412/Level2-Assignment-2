import { Pool } from 'pg';
import config from './env';

export const pool = new Pool({
  connectionString: config.connection_string
})

const createTableQuery = `
      CREATE TABLE IF NOT EXISTS users(
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) unique NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(25) CHECK (role IN ('attendee', 'organizer')) DEFAULT 'attendee',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()

      );

      CREATE TABLE IF NOT EXISTS events(
      id SERIAL PRIMARY KEY,
      title VARCHAR(100) NOT NULL,
      description VARCHAR(255) NOT NULL,
      category VARCHAR(255) NOT NULL,
      date VARCHAR(255) NOT NULL,
      location VARCHAR(255) NOT NULL,
      total_seats INT NOT NULL CHECK (total_seats >= 0),
      available_seats INT NOT NULL CHECK (available_seats >= 0 AND  available_seats <= total_seats)
      

      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()

      )



`



export const initDB = async () => {
  try {
    await pool.query(createTableQuery)

    console.log('Database is connected')
  } catch (error) {
    console.log(error)
  }
}
