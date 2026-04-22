const Joi = require('joi');

const VALID_STATUSES = ['pending', 'verified', 'review', 'rejected'];

/**
 * Validate query params for listing / export
 */
const listQuerySchema = Joi.object({
  from:     Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to:       Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status:   Joi.string().valid(...VALID_STATUSES).optional(),
  export:   Joi.string().valid('true').optional(),
  page:     Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(200).default(20),
});

/**
 * Validate body for PATCH /shipping-bills/:id
 */
const updateSchema = Joi.object({
  INV_NO:               Joi.string().allow(null, '').optional(),
  INV_DATE:             Joi.string().allow(null, '').optional(),
  SHIPPING_BILL_NO:     Joi.string().allow(null, '').optional(),
  SB_DATE:              Joi.string().allow(null, '').optional(),
  NO_OF_CARTONS:        Joi.string().allow(null, '').optional(),
  NT_WT:                Joi.string().allow(null, '').optional(),
  GR_WT:                Joi.string().allow(null, '').optional(),
  PORT_OF_LOADING:      Joi.string().allow(null, '').optional(),
  PORT_OF_DISCHARGE:    Joi.string().allow(null, '').optional(),
  COUNTRY_OF_DISCHARGE: Joi.string().allow(null, '').optional(),
  DESCRIPTION:          Joi.string().allow(null, '').optional(),
  HSN_CODE:             Joi.string().allow(null, '').optional(),
  FOB_VALUE_RS:         Joi.string().allow(null, '').optional(),
  FOB_VALUE_USD:        Joi.string().allow(null, '').optional(),
  INV_AMT_USD:          Joi.string().allow(null, '').optional(),
  RODTEP_AMT:           Joi.string().allow(null, '').optional(),
  DRAWBACK_AMT:         Joi.string().allow(null, '').optional(),
  CONTAINER_NO:         Joi.string().allow(null, '').optional(),
  LEO_NO:               Joi.string().allow(null, '').optional(),
  LEO_DATE:             Joi.string().allow(null, '').optional(),
  FREIGHT_USD:          Joi.string().allow(null, '').optional(),
  EXCHANGE_RATE:        Joi.string().allow(null, '').optional(),
  status:               Joi.string().valid(...VALID_STATUSES).optional(),
  notes:                Joi.string().allow(null, '').optional(),
}).min(1); // at least one field required

/**
 * Middleware factory — validates req.query or req.body with a Joi schema
 */
const validate = (schema, target = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[target], { abortEarly: false });
  if (error) {
    error.isJoi = true;
    return next(error);
  }
  req[target] = value; // replace with coerced values
  next();
};

module.exports = { validate, listQuerySchema, updateSchema };