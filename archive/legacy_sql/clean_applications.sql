-- Clean up dummy applications for Priya Sharma
DELETE FROM public.trial_applications 
WHERE patient_email = 'priya.sharma@gmail.com';

-- Insert a new application initiated by a doctor for Priya
INSERT INTO public.trial_applications (
    trial_id,
    trial_title,
    patient_name,
    patient_email,
    patient_phone,
    doctor_name,
    applicant_type,
    applicant_email,
    status
) VALUES (
    (SELECT id FROM public.trials WHERE title = 'GNM-1102' LIMIT 1),
    'GNM-1102',
    'Priya Sharma',
    'priya.sharma@gmail.com',
    '9892654215',
    'Dr. Vivek Mehta',
    'Doctor',
    'vivek.mehta@example.com',
    'Submitted'
);
