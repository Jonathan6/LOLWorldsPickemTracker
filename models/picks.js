const { DataTypes } = require('sequelize');
const db = require('../config/db.js');

const Picks = db.define('Picks', {
    picks_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
    },
    games_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Games',
            key: 'games_id'
        }
    },
    champions_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'Champions',
            key: 'champions_id'
        }
    },
    order: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    modelName: 'picks',
    freezeTableName: true,
    tableName: 'picks',
    timestamps: false
});

module.exports = Picks;
