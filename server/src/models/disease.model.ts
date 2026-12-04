import mongoose, { Schema, type Document } from 'mongoose'
import type { DiseaseRecord } from '@/utils/diseases/diseaseRules'

// A disease of one hero (DSA5 Regelwerk, S. 343–344; Archiv der Kräuter, S. 302–304; utils/diseases). Own model: it has
// its own lifecycle (infection → check → outbreak → days → end), keyed by statsId + userId (the hero's owner).
export interface IDiseaseDocument extends Document, DiseaseRecord {
   userId: mongoose.Types.ObjectId
   statsId: mongoose.Types.ObjectId
   // who started it: the hero's owner, the party GM, or a cause rule (Belmart, Purpurmohn, an addiction, a table result)
   source: 'player' | 'gm' | 'cause'
   createdAt: Date
}

const diseaseSchema = new Schema<IDiseaseDocument>(
   {
      userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
      statsId: { type: Schema.Types.ObjectId, ref: 'Stats', required: true, index: true },
      disease: { type: String, required: true, maxlength: 60 },
      course: { type: String, enum: ['full', 'weak', null], default: null },
      infectedDay: { type: Number, default: null },
      outbreakDay: { type: Number, default: null },
      brokeOut: { type: Boolean, default: false },
      day: { type: Number, default: 0, min: 0 },
      processed: { type: Number, default: 0, min: 0 },
      pausedDays: { type: Number, default: 0, min: 0 },
      length: { type: Number, default: null },
      lessDamage: { type: Number, default: 0, min: 0 },
      dayDice: { type: [{ _id: false, day: Number, dice: Schema.Types.Mixed }], default: [] },
      appliedConditions: { type: Schema.Types.Mixed, default: () => ({}) },
      rechecks: { type: Number, default: 0, min: 0 },
      lastRecheckDay: { type: Number, default: null },
      transformed: { type: Boolean, default: false },
      source: { type: String, enum: ['player', 'gm', 'cause'], default: 'player' },
   },
   { timestamps: true, minimize: false },
)
diseaseSchema.index({ statsId: 1, userId: 1 })

export const Disease = mongoose.model<IDiseaseDocument>('Disease', diseaseSchema)
