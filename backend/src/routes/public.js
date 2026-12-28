import express from 'express';
import { Category, CompanyContent, Location, Package } from '../models/index.js';

const router = express.Router();

router.get('/content', async (req, res, next) => {
  try {
    const content = await CompanyContent.findOne({ key: 'main' });
    res.json({ content });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.get('/locations', async (req, res, next) => {
  try {
    const locations = await Location.find({ isActive: true }).sort({
      state: 1,
      district: 1,
      taluka: 1,
      city: 1,
    });
    res.json({ locations });
  } catch (err) {
    next(err);
  }
});

router.get('/packages', async (req, res, next) => {
  try {
    const packages = await Package.find({ isActive: true }).sort({ durationDays: 1 });
    res.json({ packages });
  } catch (err) {
    next(err);
  }
});

export default router;
