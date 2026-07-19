const Joi = require('joi');

const tripPlanSchema = Joi.object({
  currentLocation: Joi.string().required().messages({
    'any.required': 'Current location is required',
    'string.empty': 'Current location cannot be empty'
  }),
  pickupLocation: Joi.string().required().messages({
    'any.required': 'Pickup location is required',
    'string.empty': 'Pickup location cannot be empty'
  }),
  dropoffLocation: Joi.string().required().messages({
    'any.required': 'Drop-off location is required',
    'string.empty': 'Drop-off location cannot be empty'
  }),
  currentCycleUsedHrs: Joi.number().min(0).max(70).required().messages({
    'number.min': 'Cycle hours cannot be less than 0',
    'number.max': 'Cycle hours cannot be greater than 70',
    'any.required': 'Current cycle hours used is required'
  })
});

module.exports = {
  tripPlanSchema
};
