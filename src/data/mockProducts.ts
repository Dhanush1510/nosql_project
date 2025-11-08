export const mockProducts = [
  {
    id: '1',
    name: 'Premium Wireless Headphones',
    price: 299.99,
    description: 'High-quality wireless headphones with noise cancellation and superior sound quality.',
    image: 'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=500',
    images: [
      'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/3394651/pexels-photo-3394651.jpeg?auto=compress&cs=tinysrgb&w=500'
    ],
    options: [
      {
        name: 'Color',
        values: ['Black', 'White', 'Silver', 'Blue']
      },
      {
        name: 'Size',
        values: ['Standard', 'Large']
      }
    ],
    specifications: [
      { name: 'Battery Life', value: '30 hours' },
      { name: 'Connectivity', value: 'Bluetooth 5.0' },
      { name: 'Weight', value: '250g' },
      { name: 'Warranty', value: '2 years' }
    ]
  },
  {
    id: '2',
    name: 'Smart Fitness Watch',
    price: 399.99,
    description: 'Advanced fitness tracking with heart rate monitoring and GPS.',
    image: 'https://images.pexels.com/photos/437037/pexels-photo-437037.jpeg?auto=compress&cs=tinysrgb&w=500',
    images: [
      'https://images.pexels.com/photos/437037/pexels-photo-437037.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/1162983/pexels-photo-1162983.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/267394/pexels-photo-267394.jpeg?auto=compress&cs=tinysrgb&w=500'
    ],
    options: [
      {
        name: 'Color',
        values: ['Black', 'White', 'Rose Gold', 'Space Gray']
      },
      {
        name: 'Band Type',
        values: ['Sport', 'Leather', 'Metal', 'Fabric']
      },
      {
        name: 'Size',
        values: ['38mm', '42mm', '44mm']
      }
    ],
    specifications: [
      { name: 'Display', value: 'OLED Retina' },
      { name: 'Water Resistance', value: '50m' },
      { name: 'Battery Life', value: '18 hours' },
      { name: 'GPS', value: 'Built-in' }
    ]
  },
  {
    id: '3',
    name: 'Professional Camera',
    price: 1299.99,
    description: 'High-resolution DSLR camera perfect for professional photography.',
    image: 'https://images.pexels.com/photos/90946/pexels-photo-90946.jpeg?auto=compress&cs=tinysrgb&w=500',
    images: [
      'https://images.pexels.com/photos/90946/pexels-photo-90946.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/51383/photo-camera-subject-photographer-51383.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/279906/pexels-photo-279906.jpeg?auto=compress&cs=tinysrgb&w=500'
    ],
    options: [
      {
        name: 'Lens Kit',
        values: ['Body Only', '18-55mm Kit', '18-135mm Kit', 'Professional Kit']
      },
      {
        name: 'Memory Card',
        values: ['32GB', '64GB', '128GB', '256GB']
      }
    ],
    specifications: [
      { name: 'Resolution', value: '24.2 MP' },
      { name: 'ISO Range', value: '100-25600' },
      { name: 'Video', value: '4K UHD' },
      { name: 'Display', value: '3.2" LCD' }
    ]
  },
  {
    id: '4',
    name: 'Gaming Laptop',
    price: 1899.99,
    description: 'High-performance gaming laptop with RTX graphics and fast processor.',
    image: 'https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=500',
    images: [
      'https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/1229861/pexels-photo-1229861.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/1714208/pexels-photo-1714208.jpeg?auto=compress&cs=tinysrgb&w=500'
    ],
    options: [
      {
        name: 'RAM',
        values: ['16GB', '32GB', '64GB']
      },
      {
        name: 'Storage',
        values: ['512GB SSD', '1TB SSD', '2TB SSD']
      },
      {
        name: 'Color',
        values: ['Black', 'Silver', 'Red']
      }
    ],
    specifications: [
      { name: 'Processor', value: 'Intel i7-12700H' },
      { name: 'Graphics', value: 'RTX 4070' },
      { name: 'Display', value: '15.6" 144Hz' },
      { name: 'Weight', value: '2.3kg' }
    ]
  },
  {
    id: '5',
    name: 'Wireless Speaker',
    price: 149.99,
    description: 'Portable Bluetooth speaker with premium sound quality and long battery life.',
    image: 'https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?auto=compress&cs=tinysrgb&w=500',
    images: [
      'https://images.pexels.com/photos/1649771/pexels-photo-1649771.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/1649772/pexels-photo-1649772.jpeg?auto=compress&cs=tinysrgb&w=500'
    ],
    options: [
      {
        name: 'Color',
        values: ['Black', 'White', 'Blue', 'Red']
      },
      {
        name: 'Size',
        values: ['Compact', 'Standard', 'Large']
      }
    ],
    specifications: [
      { name: 'Battery Life', value: '12 hours' },
      { name: 'Connectivity', value: 'Bluetooth 5.2' },
      { name: 'Water Rating', value: 'IPX7' },
      { name: 'Power Output', value: '20W' }
    ]
  },
  {
    id: '6',
    name: 'Smartphone',
    price: 899.99,
    description: 'Latest smartphone with advanced camera system and lightning-fast performance.',
    image: 'https://images.pexels.com/photos/47261/pexels-photo-47261.jpeg?auto=compress&cs=tinysrgb&w=500',
    images: [
      'https://images.pexels.com/photos/47261/pexels-photo-47261.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/699122/pexels-photo-699122.jpeg?auto=compress&cs=tinysrgb&w=500',
      'https://images.pexels.com/photos/1092644/pexels-photo-1092644.jpeg?auto=compress&cs=tinysrgb&w=500'
    ],
    options: [
      {
        name: 'Storage',
        values: ['128GB', '256GB', '512GB', '1TB']
      },
      {
        name: 'Color',
        values: ['Midnight', 'Starlight', 'Blue', 'Purple', 'Red']
      }
    ],
    specifications: [
      { name: 'Display', value: '6.1" Super Retina XDR' },
      { name: 'Camera', value: '48MP Main + 12MP Ultra Wide' },
      { name: 'Processor', value: 'A17 Pro chip' },
      { name: 'Battery', value: 'All-day battery life' }
    ]
  }
];