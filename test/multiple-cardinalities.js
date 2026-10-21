const { expect } = require('chai');
const typeVocab = require('fs').readFileSync(
	require.resolve('@balena/sbvr-types/Type.sbvr'),
);

const getField = (result, resourceName, fieldName) =>
	result.tables[resourceName].fields.find((f) => f.fieldName === fieldName);

// Each model is checked in isolation, so that the rules of one cannot affect another
const model = function (title, se, check) {
	describe(title, function () {
		const test = require('./test')(typeVocab);
		test({
			se,
			matches: (result) => {
				check(result);
				return true;
			},
		});
	});
};

const pilotLicence = `
Term: pilot
Term: licence
Fact type: pilot has licence
	Synonymous Form: licence is of pilot`;

const pilotName = `
Term: name
	Concept Type: Short Text (Type)
Term: pilot
Fact type: pilot has name`;

describe('multiple cardinality rules for the same fact type', function () {
	model(
		'exactly one followed by at most one',
		`${pilotLicence}
	Necessity: each pilot has exactly one licence.
	Necessity: each pilot has at most one licence.`,
		(result) => {
			expect(getField(result, 'pilot', 'licence')).to.include({
				dataType: 'ForeignKey',
				required: true,
			});
			expect(result.rules).to.deep.equal([]);
		},
	);

	model(
		'at most one followed by exactly one',
		`${pilotLicence}
	Necessity: each pilot has at most one licence.
	Necessity: each pilot has exactly one licence.`,
		(result) => {
			expect(getField(result, 'pilot', 'licence')).to.include({
				dataType: 'ForeignKey',
				required: true,
			});
			expect(result.rules).to.deep.equal([]);
		},
	);

	model(
		'a foreign key necessity followed by a rule with a different cardinality',
		`${pilotLicence}
	Necessity: each pilot has exactly one licence.
Rule: It is necessary that each pilot has at most one licence.`,
		(result) => {
			expect(getField(result, 'pilot', 'licence')).to.include({
				dataType: 'ForeignKey',
				required: true,
			});
			expect(result.rules).to.deep.equal([]);
		},
	);

	model(
		'an attribute necessity followed by a rule with a different cardinality',
		`${pilotName}
	Necessity: each pilot has at most one name.
Rule: It is necessary that each pilot has exactly one name.`,
		(result) => {
			expect(getField(result, 'pilot', 'name')).to.include({
				dataType: 'Short Text',
				required: true,
			});
			expect(result.rules).to.deep.equal([]);
		},
	);

	model(
		'a unique necessity followed by a rule with a different cardinality',
		`${pilotLicence}
	Necessity: each pilot has at most one licence.
	Necessity: each licence is of at most one pilot.
Rule: It is necessary that each licence is of exactly one pilot.`,
		(result) => {
			expect(getField(result, 'pilot', 'licence')).to.include({
				dataType: 'ForeignKey',
				required: false,
				index: 'UNIQUE',
			});
		},
	);
});
