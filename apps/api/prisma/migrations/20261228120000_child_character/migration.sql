-- CreateEnum
CREATE TYPE "ChildGender" AS ENUM ('BOY', 'GIRL');

-- AlterTable
ALTER TABLE "child_profiles" ADD COLUMN     "character" TEXT,
ADD COLUMN     "gender" "ChildGender";
