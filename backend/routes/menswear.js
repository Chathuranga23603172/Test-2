// backend/routes/menswear.js
const express = require('express');
const { body } = require('express-validator');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const {
    getMenswearItems,
    getMenswearItem,
    createMenswearItem,
    updateMenswearItem,
    deleteMenswearItem,
    incrementUsage,
    getAnalytics
} = require('../controllers/menswearController');

const router = express.Router();

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads/menswear');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'menswear-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    // Check file type
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed!'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: fileFilter
});

// Validation rules
const menswearValidation = [
    body('name')
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Name is required and must be between 1-100 characters'),
    
    body('type')
        .isIn(['Dress', 'Accessories', 'Footwear', 'Eyewear', 'Suits', 'Shirts', 'Pants', 'Jackets', 'Casual Wear', 'Formal Wear'])
        .withMessage('Invalid type selected'),
    
    body('brand')
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage('Brand is required and must be between 1-50 characters'),
    
    body('size')
        .isIn(['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '6', '7', '8', '9', '10', '11', '12', '13', '14', 'One Size'])
        .withMessage('Invalid size selected'),
    
    body('color')
        .trim()
        .isLength({ min: 1, max: 30 })
        .withMessage('Color is required and must be between 1-30 characters'),
    
    body('season')
        .isIn(['Spring', 'Summer', 'Fall', 'Winter', 'All Season'])
        .withMessage('Invalid season selected'),
    
    body('occasion')
        .isIn(['Casual', 'Formal', 'Business', 'Party', 'Wedding', 'Sports', 'Beach', 'Travel', 'Gym', 'Date Night'])
        .withMessage('Invalid occasion selected'),
    
    body('price')
        .isFloat({ min: 0, max: 999999 })
        .withMessage('Price must be a number between 0 and 999,999'),
    
    body('discountPercentage')
        .optional()
        .isFloat({ min: 0, max: 100 })
        .withMessage('Discount percentage must be between 0 and 100'),
    
    body('notes')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Notes cannot exceed 500 characters'),
    
    body('tags')
        .optional()
        .isArray()
        .custom((tags) => {
            if (tags.length > 10) {
                throw new Error('Maximum 10 tags allowed');
            }
            for (let tag of tags) {
                if (typeof tag !== 'string' || tag.length > 20) {
                    throw new Error('Each tag must be a string with maximum 20 characters');
                }
            }
            return true;
        })
];

// Routes

// GET /api/menswear - Get all menswear items with filters and pagination
router.get('/', getMenswearItems);

// GET /api/menswear/analytics - Get analytics and statistics
router.get('/analytics', getAnalytics);

// GET /api/menswear/:id - Get single menswear item
router.get('/:id', getMenswearItem);

// POST /api/menswear - Create new menswear item
router.post('/', upload.single('image'), menswearValidation, createMenswearItem);

// PUT /api/menswear/:id - Update menswear item
router.put('/:id', upload.single('image'), menswearValidation, updateMenswearItem);

// DELETE /api/menswear/:id - Delete menswear item
router.delete('/:id', deleteMenswearItem);

// PATCH /api/menswear/:id/usage - Increment usage count
router.patch('/:id/usage', incrementUsage);

// Error handling middleware for multer
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: 'File too large. Maximum size is 5MB.'
            });
        }
    }
    
    if (error.message === 'Only image files are allowed!') {
        return res.status(400).json({
            success: false,
            message: 'Only image files are allowed!'
        });
    }
    
    next(error);
});

module.exports = router;