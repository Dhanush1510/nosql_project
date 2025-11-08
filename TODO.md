# TODO: Fix Customer Details Submission Error

## Current Issue
- Error "Error saving details. Please try again." when submitting customer details
- Frontend validation doesn't match backend requirements, causing API rejection
- Need to ensure data is stored in MongoDB and published to Kafka

## Steps to Complete
- [x] Update frontend validation in CustomerDetailsPage.tsx to match backend rules
- [x] Test form submission with valid data to ensure storage in MongoDB
- [ ] Verify Kafka topic receives the messages
- [ ] Confirm data appears in MongoDB Compass

## Validation Rules to Implement
- Name: minimum 2 characters
- Address: minimum 10 characters
- City: minimum 2 characters
- State: minimum 2 characters
- Phone: valid mobile phone format
- Email: valid email
- ZipCode: valid postal code
