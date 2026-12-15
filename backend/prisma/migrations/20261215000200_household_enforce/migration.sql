-- Household step 3 of 3: householdId becomes required and replaces userId in
-- the unique keys and indexes. SET NOT NULL fails loudly if step 2 missed a
-- row. The userId column stays (Prisma calls it createdById).

-- DropIndex
DROP INDEX "Ingredient_userId_nameKey_key";

-- DropIndex
DROP INDEX "Supermarket_userId_nameKey_key";

-- DropIndex
DROP INDEX "PantryEntry_userId_idx";

-- DropIndex
DROP INDEX "ShoppingList_userId_idx";

-- DropIndex
DROP INDEX "ShoppingList_userId_currentMarker_key";

-- DropIndex
DROP INDEX "Expense_userId_spentAt_idx";

-- DropIndex
DROP INDEX "Category_userId_type_nameKey_key";

-- DropIndex
DROP INDEX "Recipe_userId_idx";

-- AlterTable
ALTER TABLE "Ingredient" ALTER COLUMN "householdId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Supermarket" ALTER COLUMN "householdId" SET NOT NULL;

-- AlterTable
ALTER TABLE "PantryEntry" ALTER COLUMN "householdId" SET NOT NULL;

-- AlterTable
ALTER TABLE "ShoppingList" ALTER COLUMN "householdId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Expense" ALTER COLUMN "householdId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Category" ALTER COLUMN "householdId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Recipe" ALTER COLUMN "householdId" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Ingredient_householdId_nameKey_key" ON "Ingredient"("householdId", "nameKey");

-- CreateIndex
CREATE UNIQUE INDEX "Supermarket_householdId_nameKey_key" ON "Supermarket"("householdId", "nameKey");

-- CreateIndex
CREATE INDEX "PantryEntry_householdId_idx" ON "PantryEntry"("householdId");

-- CreateIndex
CREATE INDEX "ShoppingList_householdId_idx" ON "ShoppingList"("householdId");

-- CreateIndex
CREATE UNIQUE INDEX "ShoppingList_householdId_currentMarker_key" ON "ShoppingList"("householdId", "currentMarker");

-- CreateIndex
CREATE INDEX "Expense_householdId_spentAt_idx" ON "Expense"("householdId", "spentAt");

-- CreateIndex
CREATE UNIQUE INDEX "Category_householdId_type_nameKey_key" ON "Category"("householdId", "type", "nameKey");

-- CreateIndex
CREATE INDEX "Recipe_householdId_idx" ON "Recipe"("householdId");

