// backend/models/Menswear.js
const mongoose = require('mongoose');

const menswearSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Item name is required'],
        trim: true,
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    type: {
        type: String,
        required: [true, 'Item type is required'],
        enum: ['Dress', 'Accessories', 'Footwear', 'Eyewear', 'Suits', 'Shirts', 'Pants', 'Jackets', 'Casual Wear', 'Formal Wear'],
        trim: true
    },
    brand: {
        type: String,
        required: [true, 'Brand is required'],
        trim: true,
        maxlength: [50, 'Brand name cannot exceed 50 characters']
    },
    size: {
        type: String,
        required: [true, 'Size is required'],
        enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '6', '7', '8', '9', '10', '11', '12', '13', '14', 'One Size'],
        trim: true
    },
    color: {
        type: String,
        required: [true, 'Color is required'],
        trim: true,
        maxlength: [30, 'Color name cannot exceed 30 characters']
    },
    season: {
        type: String,
        required: [true, 'Season is required'],
        enum: ['Spring', 'Summer', 'Fall', 'Winter', 'All Season'],
        trim: true
    },
    occasion: {
        type: String,
        required: [true, 'Occasion is required'],
        enum: ['Casual', 'Formal', 'Business', 'Party', 'Wedding', 'Sports', 'Beach', 'Travel', 'Gym', 'Date Night'],
        trim: true
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative'],
        max: [999999, 'Price cannot exceed 999,999']
    },
    discountPercentage: {
        type: Number,
        default: 0,
        min: [0, 'Discount cannot be negative'],
        max: [100, 'Discount cannot exceed 100%']
    },
    discountedPrice: {
        type: Number,
        default: function() {
            return this.price - (this.price * this.discountPercentage / 100);
        }
    },
    image: {
        type: String,
        default: null
    },
    usageCount: {
        type: Number,
        default: 0,
        min: [0, 'Usage count cannot be negative']
    },
    lastWorn: {
        type: Date,
        default: null
    },
    purchaseDate: {
        type: Date,
        default: Date.now
    },
    notes: {
        type: String,
        maxlength: [500, 'Notes cannot exceed 500 characters'],
        trim: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    tags: [{
        type: String,
        trim: true,
        maxlength: [20, 'Tag cannot exceed 20 characters']
    }]
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Virtual for cost per wear
menswearSchema.virtual('costPerWear').get(function() {
    if (this.usageCount === 0) return this.discountedPrice;
    return Math.round((this.discountedPrice / this.usageCount) * 100) / 100;
});

// Virtual for days since purchase
menswearSchema.virtual('daysSincePurchase').get(function() {
    if (!this.purchaseDate) return 0;
    const diffTime = Math.abs(new Date() - this.purchaseDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Pre-save middleware to calculate discounted price
menswearSchema.pre('save', function(next) {
    if (this.isModified('price') || this.isModified('discountPercentage')) {
        this.discountedPrice = this.price - (this.price * this.discountPercentage / 100);
    }
    next();
});

// Index for search optimization
menswearSchema.index({ name: 'text', brand: 'text', type: 'text' });
menswearSchema.index({ type: 1, brand: 1 });
menswearSchema.index({ occasion: 1, season: 1 });
menswearSchema.index({ price: 1 });
menswearSchema.index({ usageCount: -1 });

// Static method to get items by filter
menswearSchema.statics.getFiltered = function(filters) {
    let query = { isActive: true };
    
    if (filters.type && filters.type !== 'all') {
        query.type = filters.type;
    }
    
    if (filters.brand && filters.brand !== 'all') {
        query.brand = new RegExp(filters.brand, 'i');
    }
    
    if (filters.season && filters.season !== 'all') {
        query.season = filters.season;
    }
    
    if (filters.occasion && filters.occasion !== 'all') {
        query.occasion = filters.occasion;
    }
    
    if (filters.color) {
        query.color = new RegExp(filters.color, 'i');
    }
    
    if (filters.minPrice || filters.maxPrice) {
        query.discountedPrice = {};
        if (filters.minPrice) query.discountedPrice.$gte = filters.minPrice;
        if (filters.maxPrice) query.discountedPrice.$lte = filters.maxPrice;
    }
    
    if (filters.search) {
        query.$or = [
            { name: new RegExp(filters.search, 'i') },
            { brand: new RegExp(filters.search, 'i') },
            { type: new RegExp(filters.search, 'i') },
            { color: new RegExp(filters.search, 'i') }
        ];
    }
    
    return this.find(query);
};

// Instance method to increment usage
menswearSchema.methods.incrementUsage = function() {
    this.usageCount += 1;
    this.lastWorn = new Date();
    return this.save();
};

module.exports = mongoose.model('Menswear', menswearSchema);