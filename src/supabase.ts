// Importăm Supabase direct din cloud, fără să avem nevoie de instalare locală
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://cwmolreyhzrhhzudjqky.supabase.co';
const supabaseKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN3bW9scmV5aHpyaGh6dWRqcWt5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxMTk5OTgsImV4cCI6MjA5OTY5NTk5OH0.QFMFAX9hVYy8urxemHZpDyAPNUI99amjHczokrzAlMg'; // Pune aici cheia ta completă pe care ai copiat-o

export const supabase = createClient(supabaseUrl, supabaseKey);
