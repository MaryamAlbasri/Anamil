// Shared options for every schema:
// - timestamps: adds createdAt and updatedAt automatically
// - toJSON: API responses include "id" (like the Phase 4 sample data) and hide "__v"
export const schemaOptions = {
  timestamps: true,
  toJSON: { virtuals: true, versionKey: false },
  toObject: { virtuals: true, versionKey: false },
};

// Dates are stored as "YYYY-MM-DD" strings (same format as the front-end)
// so they never shift by a day because of time zones.
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;