import express from 'express';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

app.use(compression());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Carbon Footprint Constants & Coefficients (kg CO2e)
const EMISSION_FACTORS = {
  electricity: 0.38, // per kWh
  gas: 2.03,        // per cubic meter (m3)
  water: 0.0003,     // per liter (0.3 per m3)
  car: {
    petrol: 0.19,   // per km
    diesel: 0.17,   // per km
    hybrid: 0.10,   // per km
    ev: 0.04,       // per km
    none: 0.0
  },
  publicTransit: 0.04, // per km
  flight: {
    short: 150,     // flat per short flight (approx 1000 km)
    long: 750       // flat per long flight (approx 6000 km)
  },
  diet: {
    meatLover: 240, // kg CO2e per month (~8.0 per day)
    lowMeat: 150,   // kg CO2e per month (~5.0 per day)
    vegetarian: 105,// kg CO2e per month (~3.5 per day)
    vegan: 75       // kg CO2e per month (~2.5 per day)
  },
  foodWaste: {
    low: 0.9,       // multiplier
    medium: 1.0,    // multiplier
    high: 1.25      // multiplier
  },
  clothing: 12.5,   // per item purchased
  electronics: 150, // per device purchased (amortized monthly: approx 150/12 = 12.5 per item)
  consumptionLevel: {
    low: 40,        // kg CO2e per month (minimalist)
    average: 100,   // kg CO2e per month (standard consumption)
    high: 220       // kg CO2e per month (frequent shopping)
  }
};

// Target and National Averages (kg CO2e per month)
const COMPARISONS = {
  nationalAverage: 800, // Monthly average for a developed country citizen
  targetGoal: 200,      // IPCC target to limit warming to 1.5°C
};

// Calculate Carbon Footprint API Endpoint
app.post('/api/calculate', (req, res) => {
  try {
    const {
      // Transport
      carDistance = 0, // monthly km
      carType = 'none',
      publicTransitDistance = 0, // monthly km
      flightsShort = 0, // yearly
      flightsLong = 0, // yearly
      
      // Energy
      electricity = 0, // monthly kWh
      gas = 0,         // monthly m3
      water = 0,       // monthly liters
      
      // Food
      dietType = 'lowMeat',
      foodWaste = 'medium',
      
      // Goods
      clothingItems = 0, // monthly items
      electronicsCount = 0, // yearly items
      shoppingLevel = 'average'
    } = req.body;

    // 1. Transport Calculation (monthly)
    const carEmissions = carDistance * (EMISSION_FACTORS.car[carType] || 0);
    const transitEmissions = publicTransitDistance * EMISSION_FACTORS.publicTransit;
    const shortFlightEmissions = (flightsShort * EMISSION_FACTORS.flight.short) / 12;
    const longFlightEmissions = (flightsLong * EMISSION_FACTORS.flight.long) / 12;
    const transportTotal = carEmissions + transitEmissions + shortFlightEmissions + longFlightEmissions;

    // 2. Energy Calculation (monthly)
    const elecEmissions = electricity * EMISSION_FACTORS.electricity;
    const gasEmissions = gas * EMISSION_FACTORS.gas;
    const waterEmissions = water * EMISSION_FACTORS.water;
    const energyTotal = elecEmissions + gasEmissions + waterEmissions;

    // 3. Food Calculation (monthly)
    const baseDiet = EMISSION_FACTORS.diet[dietType] || EMISSION_FACTORS.diet.lowMeat;
    const wasteMultiplier = EMISSION_FACTORS.foodWaste[foodWaste] || EMISSION_FACTORS.foodWaste.medium;
    const foodTotal = baseDiet * wasteMultiplier;

    // 4. Goods/Shopping Calculation (monthly)
    const clothingEmissions = clothingItems * EMISSION_FACTORS.clothing;
    const electronicsEmissions = (electronicsCount * EMISSION_FACTORS.electronics) / 12;
    const generalShopping = EMISSION_FACTORS.consumptionLevel[shoppingLevel] || EMISSION_FACTORS.consumptionLevel.average;
    const goodsTotal = clothingEmissions + electronicsEmissions + generalShopping;

    // Grand Totals
    const grandTotal = transportTotal + energyTotal + foodTotal + goodsTotal;

    // Calculate percentage comparisons
    const vsAverage = ((grandTotal - COMPARISONS.nationalAverage) / COMPARISONS.nationalAverage) * 100;
    const vsTarget = ((grandTotal - COMPARISONS.targetGoal) / COMPARISONS.targetGoal) * 100;

    // Determine highest emission category
    const categories = [
      { name: 'Transport', value: transportTotal },
      { name: 'Energy', value: energyTotal },
      { name: 'Food', value: foodTotal },
      { name: 'Goods', value: goodsTotal }
    ];
    categories.sort((a, b) => b.value - a.value);
    const primaryDriver = categories[0].name;

    // Generate dynamic recommendations
    const insights = [];
    if (primaryDriver === 'Transport') {
      insights.push({
        title: 'Optimize Daily Transit',
        text: 'Transport is your largest emission contributor. Switch to public transit or carpool for your daily commute. If you drive a petrol/diesel vehicle, switching to an electric vehicle (EV) can slash your transit footprint by up to 80%.',
        impact: 'High'
      });
      if (flightsShort > 2 || flightsLong > 1) {
        insights.push({
          title: 'Fly Less, Explore Closer',
          text: 'Frequent air travel creates massive carbon spikes. Consider train journeys for short distances, combine multiple business trips, or try eco-friendly local staycations.',
          impact: 'High'
        });
      }
    } else if (primaryDriver === 'Energy') {
      insights.push({
        title: 'Upgrade Home Efficiency',
        text: 'Home energy heating and electricity are driving your emissions. Switch to LED lighting, unplug phantom loads (idle electronics), and install a programmable smart thermostat to reduce heating/cooling waste.',
        impact: 'High'
      });
      insights.push({
        title: 'Clean Energy Transition',
        text: 'Consider contacting your electricity provider to switch to a 100% green/renewable energy plan. In many areas, this can reduce your electricity emissions to zero with a simple toggle.',
        impact: 'High'
      });
    } else if (primaryDriver === 'Food') {
      insights.push({
        title: 'Try Plant-Forward Meals',
        text: 'Your diet holds your biggest carbon reduction potential. Swapping beef and lamb for poultry, fish, or plant-based proteins (beans, lentils, tofu) even 3 days a week drastically cuts greenhouse gas output.',
        impact: 'High'
      });
      if (foodWaste === 'high' || foodWaste === 'medium') {
        insights.push({
          title: 'Combat Food Waste',
          text: 'Roughly 30% of global food is wasted, rotting in landfills and creating methane. Plan meals, store food properly, and compost organic scraps to convert waste into soil health.',
          impact: 'Medium'
        });
      }
    } else {
      insights.push({
        title: 'Consumables & Circular Economy',
        text: 'Shopping, apparel, and electronics are your main drivers. Try the "5 R\'s": Refuse, Reduce, Reuse, Repurpose, Recycle. Shop secondhand and repair devices to extend their lifespan.',
        impact: 'Medium'
      });
    }

    // Always provide a secondary/general insight if they do well
    if (grandTotal < COMPARISONS.nationalAverage) {
      insights.push({
        title: 'Excellent Work!',
        text: 'Your carbon footprint is lower than the national average. To go even further, consider offsetting your remaining footprint via vetted carbon removal programs (like Gold Standard projects).',
        impact: 'Medium'
      });
    }

    res.json({
      success: true,
      totals: {
        grandTotal: Math.round(grandTotal),
        transport: Math.round(transportTotal),
        energy: Math.round(energyTotal),
        food: Math.round(foodTotal),
        goods: Math.round(goodsTotal)
      },
      comparisons: {
        vsAverage: Math.round(vsAverage),
        vsTarget: Math.round(vsTarget),
        nationalAverage: COMPARISONS.nationalAverage,
        targetGoal: COMPARISONS.targetGoal
      },
      primaryDriver,
      insights
    });

  } catch (error) {
    console.error('Calculation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate carbon footprint'
    });
  }
});

// Challenges API Endpoint (Static list of interactive action items)
app.get('/api/challenges', (req, res) => {
  const challenges = [
    {
      id: 'veg-week',
      title: 'Vegetarian Week',
      category: 'Food',
      description: 'Replace all meat products with plant-based alternatives (dairy/eggs allowed) for 7 days.',
      monthlySavings: 30, // kg CO2e saved per month if sustained
      difficulty: 'Medium',
      duration: '7 Days'
    },
    {
      id: 'bike-commute',
      title: 'Bike to Work/School',
      category: 'Transport',
      description: 'Commute via bicycle or walking instead of driving for your journeys this week.',
      monthlySavings: 45, // kg CO2e
      difficulty: 'Hard',
      duration: '5 Days'
    },
    {
      id: 'cold-wash',
      title: 'Cold Laundry Wash Only',
      category: 'Energy',
      description: 'Wash all clothes in cold water. Heating water accounts for 90% of washing machine energy.',
      monthlySavings: 8, // kg CO2e
      difficulty: 'Easy',
      duration: '1 Month'
    },
    {
      id: 'line-dry',
      title: 'Sun Dry Clothes',
      category: 'Energy',
      description: 'Use a clothesline or drying rack instead of an energy-intensive electric dryer.',
      monthlySavings: 15, // kg CO2e
      difficulty: 'Easy',
      duration: '1 Month'
    },
    {
      id: 'unplug-vampires',
      title: 'Vanquish Vampires',
      category: 'Energy',
      description: 'Unplug television consoles, microwave clocks, chargers, and computers when not in use.',
      monthlySavings: 6, // kg CO2e
      difficulty: 'Easy',
      duration: 'Ongoing'
    },
    {
      id: 'no-new-clothes',
      title: 'No-New-Clothes Month',
      category: 'Goods',
      description: 'Refrain from purchasing any new clothing or fashion accessories for 30 days.',
      monthlySavings: 25, // kg CO2e
      difficulty: 'Medium',
      duration: '30 Days'
    },
    {
      id: 'digital-cleanup',
      title: 'Digital Clean Up',
      category: 'Goods',
      description: 'Clean out email archives, old cloud files, and unsubscribe from junk. Data centers draw massive grid loads.',
      monthlySavings: 2, // kg CO2e
      difficulty: 'Easy',
      duration: '1 Day'
    },
    {
      id: 'zero-waste-day',
      title: 'Zero Food Waste Day',
      category: 'Food',
      description: 'Plan meals, utilize leftovers, freeze fresh foods, and ensure zero food is thrown away today.',
      monthlySavings: 10, // kg CO2e
      difficulty: 'Easy',
      duration: '1 Day'
    }
  ];
  res.json({ success: true, challenges });
});

// Fallback to index.html for Single Page Application routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`EcoGas Carbon Tracker listening on port ${PORT}`);
});
