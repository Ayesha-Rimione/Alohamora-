-- AlterTable
ALTER TABLE `AcademicProfile` ADD COLUMN `phone` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Course` ADD COLUMN `rating` INTEGER NULL,
    ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'completed',
    MODIFY `grade` VARCHAR(191) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE `SkillEvidence` ADD COLUMN `title` VARCHAR(191) NULL,
    ADD COLUMN `type` VARCHAR(191) NOT NULL DEFAULT 'project',
    MODIFY `url` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Course_userId_code_key` ON `Course`(`userId`, `code`);
