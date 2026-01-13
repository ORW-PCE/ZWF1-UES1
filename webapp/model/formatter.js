sap.ui.define([
	], function () {
		"use strict";

		return {
			/**
			 * Rounds the currency value to 2 digits
			 *
			 * @public
			 * @param {string} sValue value to be formatted
			 * @returns {string} formatted currency value with 2 digits
			 */
			currencyValue : function (sValue) {
				if (!sValue) {
					return "";
				}

				return parseFloat(sValue).toFixed(2);
			},
			
			dataValue: function(sValue) {
				if (!sValue || sValue.length === 0) {
					return "_";
				}
				return sValue;
			},

			calculateSum: function( aItems ) {
				if (!aItems || !aItems.length) {
					return 0;
				}
				var sum = 0;
				for (var i=0; i<aItems.length; i++ ) {
					sum = sum + parseFloat( aItems[i].WRBTR );
				}

				var format = sap.ui.core.format.NumberFormat.getFloatInstance({
					"groupingEnabled": true,  // grouping is enabled					
					"groupingSize": 3,        // the amount of digits to be grouped (here: thousand)
					"decimalSeparator": ","});

				return format.format(sum.toFixed(2));
			},

			approveStatus :  function (sStatus) {
				switch (sStatus) {
					case "9A":
					case "9Z":
					case "9D":
					case "84":
						return "Success";
					case "9C":
					case "80":
					case "82":
					case "83":
						return "Warning";
					case "9B":
					case "9Y":
					case "81":
						return "Error"					
					default:
						return "None"
				}
			},

			formStatus :  function (sStatus) {
				switch (sStatus) {
					case "9A":
					case "9Z":
					case "9D":
						return "Success";
					case "9C":
					case "80":
					case "82":
					case "83":
						return "Warning";
					case "9B":
					case "9Y":
					case "81":
						return "Error"					
					default:
						return "None"
				}				
			},

			formatMessageIcon: function(sType) {
				switch( sType ) {
					case 'W':
						return 'sap-icon://message-warning';
					case 'E':
					case 'A':
					case 'X':
						return 'sap-icon://message-error';
					default:
						return 'sap-icon://message-information';
				}
			},

			formatMessageStatus: function(sType) {
				switch( sType ) {
					case 'W':
						return 'Warning';
					case 'E':
					case 'A':
					case 'X':
						return 'Error';
					default:
						return 'Information';
				}
			},

			showMessagesContinueButton: function(bHasError, bForceHide) {
				if (bForceHide || bHasError) return false;				
				return true;
			},

			formatDetailTitle: function(sFormNumber) {
  				var oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
				//var sConstText = 'Žádost o bankovní úhradu';
				/*var sActionText;
				if (sMode === "MY_REQUESTS") {
					sActionText = ( bEdit ? 'Změna' : 'Zobrazení' );
				} else if (sMode === "MY_APPROVALS") {
					sActionText = ( (sStatus === "50") ? 'Schvalování' : 'Zobrazení' );
				} else {
					sActionText = 'Zobrazení';
				}*/
				return oBundle.getText("detailTitleA", [sFormNumber]);
			},

			allFormsEnabled: function(userRoles) {
				for (var i=0; i<userRoles.length; i++) {
					var role = userRoles[i].Role;
					if (role.indexOf("UCETNI") !== -1) return true;
					if (role.indexOf("POKLADNI") !== -1) return true;
					if (role.indexOf("ADMIN") !== -1) return true;
				}
				return false;
			},

			hideHKONT: function(form_guid, line_id, generated) {
    			var oBundle = this.getView().getModel("i18n").getResourceBundle();

				if (generated === "X") {
					const oFormObject = this.getView().getBindingContext("Data").getObject();
					if (oFormObject && oFormObject.FormData && oFormObject.FormData.DODAVATEL && oFormObject.FormData.DODAVATEL[0]) {
						return oFormObject.FormData.DODAVATEL[0].NAME1;
					} else {
						return oBundle.getText("noSupplier")
					}
					
				} else if (!line_id) {
					return oBundle.getText("newItem");
				} else {
					return oBundle.getText("item", [Number(line_id) - 1]);
				}

			}
			
			
			
			
		};

	}
);