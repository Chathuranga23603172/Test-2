// backend/controllers/menswearController.js
const Menswear = require('../models/Menswear');
const { validationResult } = require('express-validator');
const fs = require('fs');
const path = require('path');

// Get all menswear items with filters
const getMenswearItems = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 12,
            sortBy = 'createdAt',
            sortOrder = 'desc',
            type,
            brand,
            season,
            occasion,
            color,
            minPrice,
            maxPrice,
            search
        } = req.query;

        const filters = {
            type,
            brand,
            season,
            occasion,
            color,
            minPrice: minPrice ? parseFloat(minPrice) : undefined,
            maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
            search
        };

        const query = Menswear.getFiltered(filters);
        
        const sort = {};
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

        const items = await query
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .exec();

        const total = await Menswear.countDocuments(query.getQuery());

        res.json({
            success: true,
            data: items,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / limit),
                totalItems: total,
                limit: parseInt(limit)
            }
        });

    } catch (error) {
        console.error('Error fetching menswear items:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching menswear items',
            error: error.message
        });
    }
};

// Get single menswear item
const getMenswearItem = async (req, res) => {
    try {
        const item = await Menswear.findById(req.params.id);
        
        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Menswear item not found'
            });
        }

        res.json({
            success: true,
            data: item
        });

    } catch (error) {
        console.error('Error fetching menswear item:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching menswear item',
            error: error.message
        });
    }
};

// Create new menswear item
const createMenswearItem = async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation errors',
                errors: errors.array()
            });
        }

        const itemData = { ...req.body };
        
        // Handle image upload
        if (req.file) {
            itemData.image = `/uploads/menswear/${req.file.filename}`;
        }

        const item = new Menswear(itemData);
        await item.save();

        res.status(201).json({
            success: true,
            message: 'Menswear item created successfully',
            data: item
        });

    } catch (error) {
        console.error('Error creating menswear item:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating menswear item',
            error: error.message
        });
    }
};

// Update menswear item
const updateMenswearItem = async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation errors',
                errors: errors.array()
            });
        }

        const item = await Menswear.findById(req.params.id);
        
        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Menswear item not found'
            });
        }

        // Handle image update
        if (req.file) {
            // Delete old image if exists
            if (item.image) {
                const oldImagePath = path.join(__dirname, '..', item.image);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
            req.body.image = `/uploads/menswear/${req.file.filename}`;
        }

        const updatedItem = await Menswear.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        res.json({
            success: true,
            message: 'Menswear item updated successfully',
            data: updatedItem
        });

    } catch (error) {
        console.error('Error updating menswear item:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating menswear item',
            error: error.message
        });
    }
};

// Delete menswear item
const deleteMenswearItem = async (req, res) => {
    try {
        const item = await Menswear.findById(req.params.id);
        
        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Menswear item not found'
            });
        }

        // Delete image file if exists
        if (item.image) {
            const imagePath = path.join(__dirname, '..', item.image);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await Menswear.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: 'Menswear item deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting menswear item:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting menswear item',
            error: error.message
        });
    }
};

// Increment usage count
const incrementUsage = async (req, res) => {
    try {
        const item = await Menswear.findById(req.params.id);
        
        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Menswear item not found'
            });
        }

        await item.incrementUsage();

        res.json({
            success: true,
            message: 'Usage count updated',
            data: item
        });

    } catch (error) {
        console.error('Error updating usage count:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating usage count',
            error: error.message
        });
    }
};

// Get analytics/statistics
const getAnalytics = async (req, res) => {
    try {
        const totalItems = await Menswear.countDocuments({ isActive: true });
        
        const totalValue = await Menswear.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: null, total: { $sum: '$discountedPrice' } } }
        ]);

        const mostUsedItems = await Menswear.find({ isActive: true })
            .sort({ usageCount: -1 })
            .limit(5)
            .select('name type usageCount costPerWear');

        const leastUsedItems = await Menswear.find({ isActive: true })
            .sort({ usageCount: 1 })
            .limit(5)
            .select('name type usageCount costPerWear');

        const itemsByType = await Menswear.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$type', count: { $sum: 1 }, totalValue: { $sum: '$discountedPrice' } } },
            { $sort: { count: -1 } }
        ]);

        const itemsByBrand = await Menswear.aggregate([
            { $match: { isActive: true } },
            { $group: { _id: '$brand', count: { $sum: 1 }, totalValue: { $sum: '$discountedPrice' } } },
            { $sort: { count: -1 } }
        ]);

        res.json({
            success: true,
            data: {
                overview: {
                    totalItems,
                    totalValue: totalValue[0]?.total || 0
                },
                mostUsedItems,
                leastUsedItems,
                itemsByType,
                itemsByBrand
            }
        });

    } catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching analytics',
            error: error.message
        });
    }
};

module.exports = {
    getMenswearItems,
    getMenswearItem,
    createMenswearItem,
    updateMenswearItem,
    deleteMenswearItem,
    incrementUsage,
    getAnalytics
};