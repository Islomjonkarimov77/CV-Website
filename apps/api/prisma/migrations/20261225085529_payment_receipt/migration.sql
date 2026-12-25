-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "receiptData" BYTEA,
ADD COLUMN     "receiptMime" TEXT;
