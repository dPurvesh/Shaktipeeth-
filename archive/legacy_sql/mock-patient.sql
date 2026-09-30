-- Insert a dummy patient assigned to Dr. Rajesh
INSERT INTO public.patient_registrations (name, date_of_birth, gender, diagnosis, state, city, contact, email, consent, treating_doctor_email)
VALUES 
  ('Anjali Sharma', '1979-05-15', 'Female', 'Breast cancer', 'Maharashtra', 'Mumbai', '+91-9876543210', 'anjali.s@example.com', true, 'doctor@shaktipeeth.in'),
  ('Rajesh Kumar', '1962-11-20', 'Male', 'Lung cancer', 'Delhi', 'New Delhi', '+91-8765432109', 'rajesh.k@example.com', true, 'doctor@shaktipeeth.in'),
  ('Meera Patel', '1989-03-10', 'Female', 'Cervical cancer', 'Gujarat', 'Ahmedabad', '+91-7654321098', 'meera.p@example.com', true, 'investigator@shaktipeeth.in')
ON CONFLICT DO NOTHING;
