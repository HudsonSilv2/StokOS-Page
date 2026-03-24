import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { partsData } from './src/data.js';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
    console.log('Clearing existing data...');
    await supabase.from('parts').delete().neq('id', 'dummy');

    console.log(`Inserting ${partsData.length} parts...`);
    const { data, error } = await supabase.from('parts').insert(partsData);

    if (error) {
        console.error('Error seeding data:', error);
    } else {
        console.log('Successfully seeded database!');
    }
}

seed();
