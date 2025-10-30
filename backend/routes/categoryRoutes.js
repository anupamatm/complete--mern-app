const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const auth = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/adminMiddleware');

// Read categories for authenticated users
router.get('/', auth, categoryController.listCategories);
router.get('/:id', auth, categoryController.getCategory);

// Admin-only writes
router.post('/', auth, isAdmin, categoryController.createCategory);
router.put('/:id', auth, isAdmin, categoryController.updateCategory);
router.delete('/:id', auth, isAdmin, categoryController.deleteCategory);

module.exports = router;
