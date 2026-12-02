import { Schema } from 'mongoose';
import { NextResponse } from 'next/server';

export const SOFT_DELETE_SCHEMA_FIELDS = {
  isDeleted: {
    type: Boolean,
    default: false,
    index: true,
  },
  deletedAt: {
    type: Date,
    default: null,
  },
  deletedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
} as const;

export const NOT_DELETED_FILTER = { isDeleted: { $ne: true } } as const;

export interface SoftDeletedRecordSummary {
  _id: string;
  label: string;
  deletedAt?: string | Date | null;
}

export class SoftDeletedDuplicateError extends Error {
  deletedRecord: SoftDeletedRecordSummary;
  constructor(message: string, deletedRecord: SoftDeletedRecordSummary) {
    super(message);
    this.name = 'SoftDeletedDuplicateError';
    this.deletedRecord = deletedRecord;
  }
}

export function softDeleteConflictResponse(params: {
  message: string;
  deletedRecord: SoftDeletedRecordSummary;
  restoreEndpoint: string;
}) {
  return NextResponse.json(
    {
      success: false,
      error: params.message,
      code: 'SOFT_DELETED_DUPLICATE',
      deletedRecord: params.deletedRecord,
      restoreEndpoint: params.restoreEndpoint,
    },
    { status: 409 },
  );
}
