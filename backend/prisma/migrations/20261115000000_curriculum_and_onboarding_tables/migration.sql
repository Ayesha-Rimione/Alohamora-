-- AlterTable
ALTER TABLE `AcademicProfile`
    MODIFY `degree` VARCHAR(191) NOT NULL DEFAULT '',
    MODIFY `academicYear` VARCHAR(191) NOT NULL DEFAULT '',
    MODIFY `semester` VARCHAR(191) NOT NULL DEFAULT '',
    MODIFY `targetRole` VARCHAR(191) NOT NULL DEFAULT '',
    MODIFY `targetCgpa` DOUBLE NOT NULL DEFAULT 0,
    MODIFY `upcomingCredits` INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `CurriculumCourse` (
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `credits` DOUBLE NOT NULL,
    `semester` INTEGER NOT NULL,
    `description` TEXT NULL,
    `topics` TEXT NULL,
    `projects` TEXT NULL,
    `co1` TEXT NULL,
    `co2` TEXT NULL,
    `co3` TEXT NULL,
    `co4` TEXT NULL,
    `co5` TEXT NULL,
    `program` VARCHAR(191) NOT NULL,
    `curriculumVersion` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `StudentCourse` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `courseCode` VARCHAR(191) NOT NULL,
    `status` ENUM('completed', 'not_taken', 'in_progress') NOT NULL DEFAULT 'completed',
    `grade` VARCHAR(191) NULL,
    `gradePoints` DOUBLE NULL,
    `understanding` INTEGER NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `StudentCourse_userId_idx`(`userId`),
    UNIQUE INDEX `StudentCourse_userId_courseCode_key`(`userId`, `courseCode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OnboardingProgress` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `currentStep` INTEGER NOT NULL DEFAULT 1,
    `draftJson` TEXT NULL,
    `completedAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `OnboardingProgress_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CourseSkillMap` (
    `id` VARCHAR(191) NOT NULL,
    `courseCode` VARCHAR(191) NOT NULL,
    `skillId` VARCHAR(191) NOT NULL,
    `suggestedLevelCap` INTEGER NOT NULL,

    UNIQUE INDEX `CourseSkillMap_courseCode_skillId_key`(`courseCode`, `skillId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `StudentCourse` ADD CONSTRAINT `StudentCourse_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `StudentCourse` ADD CONSTRAINT `StudentCourse_courseCode_fkey` FOREIGN KEY (`courseCode`) REFERENCES `CurriculumCourse`(`code`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `OnboardingProgress` ADD CONSTRAINT `OnboardingProgress_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseSkillMap` ADD CONSTRAINT `CourseSkillMap_courseCode_fkey` FOREIGN KEY (`courseCode`) REFERENCES `CurriculumCourse`(`code`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CourseSkillMap` ADD CONSTRAINT `CourseSkillMap_skillId_fkey` FOREIGN KEY (`skillId`) REFERENCES `Skill`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
