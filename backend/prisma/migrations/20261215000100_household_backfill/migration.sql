-- Household step 2 of 3: every existing user gets a household of one and their
-- rows move into it. The household id is derived from the user id, so both
-- INSERTs agree without a temp table. Safe to re-run: ON CONFLICT skips users
-- already set up, and the UPDATEs only touch rows with no household yet.

WITH users AS (
  SELECT "userId" FROM "Ingredient"
  UNION SELECT "userId" FROM "Supermarket"
  UNION SELECT "userId" FROM "Category"
  UNION SELECT "userId" FROM "PantryEntry"
  UNION SELECT "userId" FROM "ShoppingList"
  UNION SELECT "userId" FROM "Recipe"
  UNION SELECT "userId" FROM "Expense"
)
INSERT INTO "Household" ("id", "createdAt")
SELECT 'hh_' || md5("userId"), now() FROM users
ON CONFLICT ("id") DO NOTHING;

WITH users AS (
  SELECT "userId" FROM "Ingredient"
  UNION SELECT "userId" FROM "Supermarket"
  UNION SELECT "userId" FROM "Category"
  UNION SELECT "userId" FROM "PantryEntry"
  UNION SELECT "userId" FROM "ShoppingList"
  UNION SELECT "userId" FROM "Recipe"
  UNION SELECT "userId" FROM "Expense"
)
INSERT INTO "HouseholdMember" ("userId", "householdId", "joinedAt")
SELECT "userId", 'hh_' || md5("userId"), now() FROM users
ON CONFLICT ("userId") DO NOTHING;

UPDATE "Ingredient" t SET "householdId" = m."householdId"
  FROM "HouseholdMember" m WHERE m."userId" = t."userId" AND t."householdId" IS NULL;
UPDATE "Supermarket" t SET "householdId" = m."householdId"
  FROM "HouseholdMember" m WHERE m."userId" = t."userId" AND t."householdId" IS NULL;
UPDATE "Category" t SET "householdId" = m."householdId"
  FROM "HouseholdMember" m WHERE m."userId" = t."userId" AND t."householdId" IS NULL;
UPDATE "PantryEntry" t SET "householdId" = m."householdId"
  FROM "HouseholdMember" m WHERE m."userId" = t."userId" AND t."householdId" IS NULL;
UPDATE "ShoppingList" t SET "householdId" = m."householdId"
  FROM "HouseholdMember" m WHERE m."userId" = t."userId" AND t."householdId" IS NULL;
UPDATE "Recipe" t SET "householdId" = m."householdId"
  FROM "HouseholdMember" m WHERE m."userId" = t."userId" AND t."householdId" IS NULL;
UPDATE "Expense" t SET "householdId" = m."householdId"
  FROM "HouseholdMember" m WHERE m."userId" = t."userId" AND t."householdId" IS NULL;
