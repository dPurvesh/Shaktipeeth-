CREATE OR REPLACE FUNCTION get_table_policies(t_name text)
RETURNS json AS $$
  SELECT json_agg(row_to_json(p)) 
  FROM pg_policies p 
  WHERE tablename = t_name;
$$ LANGUAGE sql SECURITY DEFINER;
